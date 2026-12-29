import type { DailyTask, DailyTaskKind, EconomyReward, Subject } from './types';

export interface LevelInfo {
  level: number;
  currentLevelXp: number;
  nextLevelXp: number;
  progress: number;
}

export interface StreakUpdateResult {
  streak: number;
  lastStudyDate: string;
  incremented: boolean;
  broken: boolean;
}

export interface DailyTaskEvent {
  kind: DailyTaskKind;
  subject?: Subject;
  amount?: number;
}

interface TaskTemplate {
  key: string;
  title: string;
  description: string;
  kind: DailyTaskKind;
  subject?: Subject;
  target: number;
  rewardXp: number;
  rewardGems: number;
}

const DAILY_TASK_POOL: TaskTemplate[] = [
  {
    key: 'lesson-any-1',
    title: '完成 1 节微课',
    description: '任意学科完成 1 节知识点学习',
    kind: 'lesson',
    target: 1,
    rewardXp: 30,
    rewardGems: 5,
  },
  {
    key: 'quiz-any-5',
    title: '答对 5 道练习题',
    description: '在课堂或复习中累计答对 5 题',
    kind: 'quiz',
    target: 5,
    rewardXp: 25,
    rewardGems: 4,
  },
  {
    key: 'review-any-3',
    title: '消灭 3 道错题',
    description: '在错题复习本中完成 3 次复习',
    kind: 'review',
    target: 3,
    rewardXp: 35,
    rewardGems: 6,
  },
  {
    key: 'story-any-1',
    title: '阅读 1 篇分级故事',
    description: '读完 1 篇中文或英文小故事并答题',
    kind: 'story',
    target: 1,
    rewardXp: 30,
    rewardGems: 5,
  },
  {
    key: 'speaking-en-3',
    title: '跟读朗读 3 次',
    description: '点击语音按钮跟读课文或英语对话',
    kind: 'speaking',
    subject: 'english',
    target: 3,
    rewardXp: 20,
    rewardGems: 4,
  },
  {
    key: 'math-viz-1',
    title: '探索 1 个数学交互页',
    description: '打开 1 个数学可视化或趣味游戏页动手操作',
    kind: 'math_viz',
    subject: 'math',
    target: 1,
    rewardXp: 25,
    rewardGems: 5,
  },
  {
    key: 'chinese-quiz-3',
    title: '语文小练手 3 题',
    description: '在语文学科中答对 3 道练习题',
    kind: 'quiz',
    subject: 'chinese',
    target: 3,
    rewardXp: 20,
    rewardGems: 4,
  },
  {
    key: 'science-lesson-1',
    title: '完成 1 节科学探究',
    description: '学习 1 节科学微课并看懂小实验提示',
    kind: 'lesson',
    subject: 'science',
    target: 1,
    rewardXp: 30,
    rewardGems: 5,
  },
];

/**
 * 将 Date 转为本地时区 YYYY-MM-DD 字符串。
 */
export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * 计算两个 YYYY-MM-DD 日期字符串相差的天数（to - from）。
 */
export function diffDateKeys(fromKey: string, toKey: string): number {
  const parse = (key: string) => {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key);
    if (!match) return NaN;
    return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  };
  const fromMs = parse(fromKey);
  const toMs = parse(toKey);
  if (!Number.isFinite(fromMs) || !Number.isFinite(toMs)) return NaN;
  return Math.round((toMs - fromMs) / (24 * 60 * 60 * 1000));
}

/**
 * 经验值换算等级（线性递增：第 L 级需要 100 * L XP 升下一级）。
 */
export function calculateLevel(xp: number): LevelInfo {
  const safeXp = Math.max(0, Math.floor(xp));
  let level = 1;
  let remaining = safeXp;
  let needed = 100;

  while (remaining >= needed) {
    remaining -= needed;
    level += 1;
    needed = level * 100;
  }

  return {
    level,
    currentLevelXp: remaining,
    nextLevelXp: needed,
    progress: needed > 0 ? Math.min(1, Number((remaining / needed).toFixed(4))) : 0,
  };
}

/**
 * 计算单题作答奖励：含连击 XP/宝石加成。
 */
export function calculateAnswerReward(params: {
  isCorrect: boolean;
  combo: number;
  isReview?: boolean;
}): EconomyReward {
  if (!params.isCorrect) {
    return {
      xp: 2,
      gems: 0,
      comboBonus: 0,
      reason: '坚持作答鼓励',
    };
  }

  const safeCombo = Math.max(1, Math.floor(params.combo));
  const baseXp = params.isReview ? 12 : 10;
  const comboBonus = Math.min(safeCombo - 1, 5) * 2;
  const baseGems = 1;
  const extraGems = safeCombo >= 5 ? 2 : safeCombo >= 3 ? 1 : 0;

  return {
    xp: baseXp + comboBonus,
    gems: baseGems + extraGems,
    comboBonus,
    reason: safeCombo >= 3 ? `连对 ${safeCombo} 题` : '回答正确',
  };
}

/**
 * 计算完成一节课的结算奖励。
 */
export function calculateLessonReward(params: {
  correctCount: number;
  totalCount: number;
  streak?: number;
}): EconomyReward {
  const safeTotal = Math.max(0, params.totalCount);
  const safeCorrect = Math.max(0, Math.min(params.correctCount, safeTotal));
  const isPerfect = safeTotal > 0 && safeCorrect === safeTotal;
  const baseXp = 30;
  const accuracyXp = isPerfect ? 15 : safeCorrect * 2;
  const streakBonus =
    params.streak && params.streak >= 3
      ? Math.min(params.streak, 10) * 2
      : 0;
  const gems = isPerfect ? 6 : 3;

  return {
    xp: baseXp + accuracyXp + streakBonus,
    gems,
    streakBonus,
    reason: isPerfect ? '全对通关微课' : '完成微课学习',
  };
}

/**
 * 更新连续学习天数（streak）。
 */
export function updateStreak(
  prevLastStudyDate: string | null,
  prevStreak: number,
  todayKey: string = getLocalDateKey(),
): StreakUpdateResult {
  const safePrevStreak = Math.max(0, Math.floor(prevStreak));
  if (!prevLastStudyDate) {
    return {
      streak: 1,
      lastStudyDate: todayKey,
      incremented: true,
      broken: false,
    };
  }

  const gap = diffDateKeys(prevLastStudyDate, todayKey);
  if (!Number.isFinite(gap) || gap < 0) {
    // 日期异常或设备时钟回拨时，保持当前连续天数不误清零
    return {
      streak: Math.max(1, safePrevStreak),
      lastStudyDate: prevLastStudyDate,
      incremented: false,
      broken: false,
    };
  }
  if (gap === 0) {
    return {
      streak: Math.max(1, safePrevStreak),
      lastStudyDate: todayKey,
      incremented: false,
      broken: false,
    };
  }
  if (gap === 1) {
    return {
      streak: safePrevStreak + 1,
      lastStudyDate: todayKey,
      incremented: true,
      broken: false,
    };
  }

  return {
    streak: 1,
    lastStudyDate: todayKey,
    incremented: true,
    broken: safePrevStreak > 0,
  };
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function createRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * 基于本地日期字符串（YYYY-MM-DD）确定性生成 3 个不重复的每日任务（无需后端）。
 */
export function generateDailyTasks(
  dateKey: string = getLocalDateKey(),
  profileId: string = 'default',
): DailyTask[] {
  const rng = createRng(hashSeed(`${dateKey}::${profileId}`));
  const pool = [...DAILY_TASK_POOL];
  const chosen: TaskTemplate[] = [];

  // 优先保证每天包含不同的任务类型（kind）
  const usedKinds = new Set<DailyTaskKind>();
  let guard = 0;
  while (chosen.length < 3 && pool.length > 0 && guard < 32) {
    guard += 1;
    const idx = Math.floor(rng() * pool.length);
    const candidate = pool[idx];
    if (usedKinds.has(candidate.kind) && pool.some((t) => !usedKinds.has(t.kind))) {
      continue;
    }
    pool.splice(idx, 1);
    usedKinds.add(candidate.kind);
    chosen.push(candidate);
  }

  return chosen.map((tpl, index) => ({
    id: `${dateKey}-${tpl.key}-${index + 1}`,
    date: dateKey,
    title: tpl.title,
    description: tpl.description,
    kind: tpl.kind,
    subject: tpl.subject,
    target: tpl.target,
    progress: 0,
    completed: false,
    rewardXp: tpl.rewardXp,
    rewardGems: tpl.rewardGems,
  }));
}

/**
 * 推进每日任务进度并返回刚刚新完成的任务列表。
 */
export function applyDailyTaskProgress(
  tasks: DailyTask[],
  event: DailyTaskEvent,
): { tasks: DailyTask[]; newlyCompleted: DailyTask[]; reward: EconomyReward } {
  const delta = Math.max(1, event.amount ?? 1);
  const newlyCompleted: DailyTask[] = [];
  let xp = 0;
  let gems = 0;

  const nextTasks = tasks.map((task) => {
    if (task.completed) return task;
    if (task.kind !== event.kind) return task;
    if (task.subject && event.subject && task.subject !== event.subject) {
      return task;
    }

    const nextProgress = Math.min(task.target, task.progress + delta);
    const completed = nextProgress >= task.target;
    const updated: DailyTask = {
      ...task,
      progress: nextProgress,
      completed,
    };

    if (completed) {
      newlyCompleted.push(updated);
      xp += updated.rewardXp;
      gems += updated.rewardGems;
    }
    return updated;
  });

  return {
    tasks: nextTasks,
    newlyCompleted,
    reward: {
      xp,
      gems,
      reason: newlyCompleted.length > 0 ? '完成每日任务' : undefined,
    },
  };
}
