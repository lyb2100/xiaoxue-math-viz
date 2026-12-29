import type { SRSCard, Subject } from './types';

export const DEFAULT_REVIEW_LIMIT = 5;
export const DEFAULT_EASE_FACTOR = 2.5;
export const MIN_EASE_FACTOR = 1.3;
export const MASTERED_STREAK_THRESHOLD = 4;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * 固定阶梯间隔（天），适合小学阶段错题复习节奏：
 * 首次答错立即回炉（0 天）；答对后按 1 -> 2 -> 4 -> 7 -> 15 -> 30 天拉长。
 */
const INTERVAL_LADDER_DAYS = [0, 1, 2, 4, 7, 15, 30];

export interface SRSCardInput {
  questionId: string;
  subject: Subject;
  lessonId?: string;
  storyId?: string;
  prompt?: string;
}

export interface SRSStats {
  total: number;
  due: number;
  learning: number;
  mastered: number;
}

function toIso(nowMs: number): string {
  return new Date(nowMs).toISOString();
}

function parseTimestamp(iso: string | undefined): number {
  if (!iso) return 0;
  const parsed = Date.parse(iso);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * 根据连续答对次数与熟练因子计算下次复习间隔（天）。
 */
export function calculateNextIntervalDays(
  streak: number,
  easeFactor: number = DEFAULT_EASE_FACTOR,
): number {
  if (streak <= 0) return 0;
  if (streak < INTERVAL_LADDER_DAYS.length) {
    return INTERVAL_LADDER_DAYS[streak];
  }
  const base = INTERVAL_LADDER_DAYS[INTERVAL_LADDER_DAYS.length - 1];
  const extraSteps = streak - (INTERVAL_LADDER_DAYS.length - 1);
  return Math.max(base, Math.round(base * Math.pow(easeFactor / 1.8, extraSteps)));
}

/**
 * 判断某张错题卡在给定时间是否到期。
 */
export function isCardDue(card: SRSCard, nowMs: number = Date.now()): boolean {
  if (card.mastered) return false;
  return parseTimestamp(card.nextReviewAt) <= nowMs;
}

/**
 * 记录一次答错：新建或重置该题的 SRS 卡片并立即回炉（nextReviewAt = now）。
 */
export function recordWrongAnswer(
  cards: Record<string, SRSCard>,
  input: SRSCardInput,
  nowMs: number = Date.now(),
): Record<string, SRSCard> {
  const existing = cards[input.questionId];
  const nowIso = toIso(nowMs);
  const nextEase = existing
    ? Math.max(MIN_EASE_FACTOR, Number((existing.easeFactor - 0.2).toFixed(2)))
    : DEFAULT_EASE_FACTOR;

  const updated: SRSCard = {
    questionId: input.questionId,
    subject: input.subject,
    lessonId: input.lessonId ?? existing?.lessonId,
    storyId: input.storyId ?? existing?.storyId,
    prompt: input.prompt ?? existing?.prompt,
    wrongCount: (existing?.wrongCount ?? 0) + 1,
    streak: 0,
    intervalDays: 0,
    easeFactor: nextEase,
    lastReviewedAt: nowIso,
    nextReviewAt: nowIso,
    mastered: false,
  };

  return {
    ...cards,
    [input.questionId]: updated,
  };
}

/**
 * 记录一次答对：提升连续正确次数与熟练度，并按间隔重复规则延后下次复习时间。
 * 若卡片此前不在错题本中，默认不强制入库（返回原对象）；传入 createIfMissing=false 保持轻量。
 */
export function recordCorrectAnswer(
  cards: Record<string, SRSCard>,
  questionId: string,
  nowMs: number = Date.now(),
): Record<string, SRSCard> {
  const existing = cards[questionId];
  if (!existing) {
    return cards;
  }

  const nextStreak = existing.streak + 1;
  const nextEase = Number(Math.min(3.0, existing.easeFactor + 0.1).toFixed(2));
  const intervalDays = calculateNextIntervalDays(nextStreak, nextEase);
  const nextReviewMs = nowMs + intervalDays * DAY_MS;

  const updated: SRSCard = {
    ...existing,
    streak: nextStreak,
    intervalDays,
    easeFactor: nextEase,
    lastReviewedAt: toIso(nowMs),
    nextReviewAt: toIso(nextReviewMs),
    mastered: nextStreak >= MASTERED_STREAK_THRESHOLD,
  };

  return {
    ...cards,
    [questionId]: updated,
  };
}

/**
 * 统一的 SRS 复习入口：根据作答对错更新错题卡。
 */
export function recordSRSReview(
  cards: Record<string, SRSCard>,
  input: SRSCardInput,
  isCorrect: boolean,
  nowMs: number = Date.now(),
): Record<string, SRSCard> {
  if (isCorrect) {
    return recordCorrectAnswer(cards, input.questionId, nowMs);
  }
  return recordWrongAnswer(cards, input, nowMs);
}

/**
 * 获取当前到期的错题复习队列，每轮默认最多 5 题。
 * 排序优先级：熟练度（streak）低者优先 -> 到期时间更早者优先 -> 错误次数多者优先。
 */
export function getDueCards(
  cards: Record<string, SRSCard>,
  nowMs: number = Date.now(),
  limit: number = DEFAULT_REVIEW_LIMIT,
  subject?: Subject,
): SRSCard[] {
  if (limit <= 0) return [];

  return Object.values(cards)
    .filter((card) => {
      if (subject && card.subject !== subject) return false;
      return isCardDue(card, nowMs);
    })
    .sort((a, b) => {
      if (a.streak !== b.streak) return a.streak - b.streak;
      const aDue = parseTimestamp(a.nextReviewAt);
      const bDue = parseTimestamp(b.nextReviewAt);
      if (aDue !== bDue) return aDue - bDue;
      return b.wrongCount - a.wrongCount;
    })
    .slice(0, limit);
}

/**
 * 统计错题本整体进度。
 */
export function getSRSStats(
  cards: Record<string, SRSCard>,
  nowMs: number = Date.now(),
  subject?: Subject,
): SRSStats {
  const list = Object.values(cards).filter(
    (card) => !subject || card.subject === subject,
  );
  let due = 0;
  let mastered = 0;
  for (const card of list) {
    if (card.mastered) {
      mastered += 1;
    } else if (isCardDue(card, nowMs)) {
      due += 1;
    }
  }
  return {
    total: list.length,
    due,
    mastered,
    learning: list.length - mastered,
  };
}
