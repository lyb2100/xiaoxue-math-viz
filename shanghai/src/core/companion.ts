import type { ChildProfile, MascotMood, MemoryStage, SRSCard } from './types';

export interface GrowthMessageContext {
  subject?: string;
  streak?: number;
  combo?: number;
  wrongCount?: number;
  minutes?: number;
  seed?: number;
}

const GROWTH_MESSAGES: Record<MascotMood, string[]> = {
  idle: [
    '准备好开启今天的探索了吗？',
    '慢慢来，每一步思考都有价值！',
    '点一点翻页，发现新本领吧。',
    '先想一想再选，思路会更清晰！',
  ],
  happy: [
    '你用的方法真巧妙，继续保持！',
    '太棒了，你的坚持正在开花结果！',
    '一步步拆解问题，你做得真稳！',
    '答对啦！刚才的仔细审题立大功！',
  ],
  thinking: [
    '先画个图或数一数，答案藏在里面。',
    '慢一点没关系，再读一遍关键词吧。',
    '试试排除法，思路马上就打开啦。',
    '好问题！停下来想想为什么会这样。',
  ],
  encourage: [
    '差一点点！换个思路再试一次吧。',
    '答错也是成长，错题是在帮我们记住！',
    '别着急，你已经找到一半线索啦！',
    '再坚持一下，大脑正在变得更灵活！',
  ],
  rest: [
    '专注15分钟啦，看看远处放松眼睛。',
    '站起来伸个懒腰，喝口水更精神！',
    '眼睛辛苦了，眨眨眼休息20秒吧。',
    '学得真认真，歇一歇效率更高哦！',
  ],
};

function pickMessage(messages: string[], seed: number): string {
  const index = Math.abs(Math.floor(seed)) % messages.length;
  return messages[index];
}

/**
 * 返回成长型思维短鼓励（≤18字，夸策略/努力/坚持）。
 */
export function getGrowthMessage(
  mood: MascotMood,
  context?: GrowthMessageContext,
): string {
  const pool = GROWTH_MESSAGES[mood] ?? GROWTH_MESSAGES.idle;
  if (typeof context?.seed === 'number' && Number.isFinite(context.seed)) {
    return pickMessage(pool, context.seed);
  }
  const derivedSeed =
    (context?.combo ?? 0) +
    (context?.streak ?? 0) +
    (context?.wrongCount ?? 0) +
    (context?.minutes ?? 0) +
    (context?.subject ? context.subject.length : 0);
  return pickMessage(pool, derivedSeed);
}

/**
 * 专注满 15 分钟（默认 900 秒）时温和提示护眼伸懒腰。
 */
export function shouldSuggestBreak(
  sessionSeconds: number,
  lastBreakAtSeconds: number = 0,
  intervalSeconds: number = 900,
): boolean {
  if (!Number.isFinite(sessionSeconds) || sessionSeconds <= 0) return false;
  if (!Number.isFinite(intervalSeconds) || intervalSeconds <= 0) return false;
  const baseline = Number.isFinite(lastBreakAtSeconds) ? Math.max(0, lastBreakAtSeconds) : 0;
  return sessionSeconds - baseline >= intervalSeconds;
}

const EBBINGHAUS_STAGES: ReadonlyArray<{
  key: MemoryStage['key'];
  label: string;
  targetDays: number;
  matches: (intervalDays: number) => boolean;
}> = [
  { key: 'day1', label: 'Day 1', targetDays: 1, matches: (d) => d <= 1 },
  { key: 'day3', label: 'Day 3', targetDays: 3, matches: (d) => d > 1 && d <= 3 },
  { key: 'day7', label: 'Day 7', targetDays: 7, matches: (d) => d > 3 && d <= 7 },
  { key: 'day14', label: 'Day 14', targetDays: 14, matches: (d) => d > 7 && d < 30 },
  { key: 'day30', label: 'Day 30+', targetDays: 30, matches: (d) => d >= 30 },
];

/**
 * 将 SRSCard.intervalDays 映射为艾宾浩斯 5 级阶段，返回计数与百分比。
 */
export function getMemoryStages(srsCards: Record<string, SRSCard>): MemoryStage[] {
  const cards = Object.values(srsCards ?? {});
  const total = cards.length;
  const counts = [0, 0, 0, 0, 0];

  for (const card of cards) {
    const days = Number.isFinite(card.intervalDays) ? Math.max(0, card.intervalDays) : 0;
    const idx = EBBINGHAUS_STAGES.findIndex((stage) => stage.matches(days));
    if (idx >= 0) {
      counts[idx] += 1;
    }
  }

  return EBBINGHAUS_STAGES.map((stage, idx) => ({
    key: stage.key,
    label: stage.label,
    targetDays: stage.targetDays,
    count: counts[idx],
    percent: total > 0 ? Math.round((counts[idx] / total) * 100) : 0,
  }));
}

/**
 * 获取指定日期的学习分钟数（保留 1 位小数，避免浮点误差）。
 */
export function getTodayStudyMinutes(profile: ChildProfile, dateStr: string): number {
  const value = profile.studyMinutesByDate?.[dateStr];
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return 0;
  }
  return Math.round(value * 10) / 10;
}

/**
 * 累加指定日期的学习分钟数，返回新的 ChildProfile 对象（纯函数）。
 */
export function addStudyMinutes(
  profile: ChildProfile,
  dateStr: string,
  minutes: number,
): ChildProfile {
  if (!dateStr || !Number.isFinite(minutes) || minutes <= 0) {
    return profile;
  }
  const current = getTodayStudyMinutes(profile, dateStr);
  const next = Math.round((current + minutes) * 10) / 10;
  return {
    ...profile,
    studyMinutesByDate: {
      ...(profile.studyMinutesByDate ?? {}),
      [dateStr]: next,
    },
  };
}
