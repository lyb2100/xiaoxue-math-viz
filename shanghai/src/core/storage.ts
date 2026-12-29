import { generateDailyTasks, getLocalDateKey } from './economy';
import type {
  AppSettings,
  AppState,
  ChildProfile,
  Grade,
  Semester,
  SRSCard,
} from './types';

export const STORAGE_KEY = 'huxiaoban:app-state:v1';
export const APP_STATE_VERSION = 1;
export const BACKUP_FORMAT = 'huxiaoban-backup';

export const DEFAULT_SETTINGS: AppSettings = {
  speechRate: 1.0,
  autoSpeak: false,
  soundEnabled: true,
};

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface BackupPayload {
  format: typeof BACKUP_FORMAT;
  version: number;
  exportedAt: string;
  state: AppState;
}

export interface SaveResult {
  ok: boolean;
  error?: string;
}

export type ParseBackupResult =
  | { ok: true; state: AppState }
  | { ok: false; error: string };

export interface MergeResult {
  state: AppState;
  addedProfiles: number;
  mergedProfiles: number;
}

const memoryFallbackMap = new Map<string, string>();

const memoryStorage: StorageLike = {
  getItem(key: string) {
    return memoryFallbackMap.get(key) ?? null;
  },
  setItem(key: string, value: string) {
    memoryFallbackMap.set(key, value);
  },
  removeItem(key: string) {
    memoryFallbackMap.delete(key);
  },
};

function resolveStorage(customStorage?: StorageLike): StorageLike {
  if (customStorage) return customStorage;
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
      const ls = globalThis.localStorage;
      if (ls && typeof ls.getItem === 'function' && typeof ls.setItem === 'function') {
        return ls;
      }
    }
  } catch {
    // 隐私模式或受限环境中访问 localStorage 可能抛错
  }
  return memoryStorage;
}

function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidGrade(value: unknown): value is Grade {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5;
}

function isValidSemester(value: unknown): value is Semester {
  return value === 1 || value === 2;
}

function normalizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return Array.from(
    new Set(value.filter((item): item is string => typeof item === 'string' && item.length > 0)),
  );
}

function normalizeSRSCards(value: unknown): Record<string, SRSCard> {
  if (!isRecord(value)) return {};
  const result: Record<string, SRSCard> = {};
  for (const [key, raw] of Object.entries(value)) {
    if (!isRecord(raw)) continue;
    if (typeof raw.questionId !== 'string' || typeof raw.subject !== 'string') {
      continue;
    }
    result[key] = {
      questionId: raw.questionId,
      subject: raw.subject as SRSCard['subject'],
      lessonId: typeof raw.lessonId === 'string' ? raw.lessonId : undefined,
      storyId: typeof raw.storyId === 'string' ? raw.storyId : undefined,
      prompt: typeof raw.prompt === 'string' ? raw.prompt : undefined,
      wrongCount: typeof raw.wrongCount === 'number' && Number.isFinite(raw.wrongCount) ? Math.max(0, raw.wrongCount) : 0,
      streak: typeof raw.streak === 'number' && Number.isFinite(raw.streak) ? Math.max(0, raw.streak) : 0,
      intervalDays: typeof raw.intervalDays === 'number' && Number.isFinite(raw.intervalDays) ? Math.max(0, raw.intervalDays) : 0,
      easeFactor: typeof raw.easeFactor === 'number' && Number.isFinite(raw.easeFactor) ? Math.max(1.3, raw.easeFactor) : 2.5,
      lastReviewedAt: typeof raw.lastReviewedAt === 'string' ? raw.lastReviewedAt : new Date(0).toISOString(),
      nextReviewAt: typeof raw.nextReviewAt === 'string' ? raw.nextReviewAt : new Date(0).toISOString(),
      mastered: typeof raw.mastered === 'boolean' ? raw.mastered : false,
    };
  }
  return result;
}

function normalizeStudyMinutesMap(value: unknown): Record<string, number> {
  if (!isRecord(value)) return {};
  const result: Record<string, number> = {};
  for (const [key, raw] of Object.entries(value)) {
    if (typeof key !== 'string' || !key.trim()) continue;
    if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0) {
      result[key] = Math.round(raw * 10) / 10;
    }
  }
  return result;
}

function normalizeProfile(raw: unknown, now: Date = new Date()): ChildProfile | null {
  if (!isRecord(raw)) return null;
  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : null;
  const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : null;
  if (!id || !name) return null;

  const todayKey = getLocalDateKey(now);
  const nowIso = now.toISOString();
  const dailyDate = typeof raw.dailyDate === 'string' ? raw.dailyDate : null;
  const dailyTasks =
    Array.isArray(raw.dailyTasks) && raw.dailyTasks.length > 0 && dailyDate === todayKey
      ? (raw.dailyTasks as ChildProfile['dailyTasks'])
      : generateDailyTasks(todayKey, id);

  return {
    id,
    name,
    avatar: typeof raw.avatar === 'string' && raw.avatar.trim() ? raw.avatar : '🐼',
    grade: isValidGrade(raw.grade) ? raw.grade : 3,
    semester: isValidSemester(raw.semester) ? raw.semester : 1,
    xp: typeof raw.xp === 'number' && Number.isFinite(raw.xp) ? Math.max(0, Math.floor(raw.xp)) : 0,
    gems: typeof raw.gems === 'number' && Number.isFinite(raw.gems) ? Math.max(0, Math.floor(raw.gems)) : 0,
    streak: typeof raw.streak === 'number' && Number.isFinite(raw.streak) ? Math.max(0, Math.floor(raw.streak)) : 0,
    lastStudyDate: typeof raw.lastStudyDate === 'string' ? raw.lastStudyDate : null,
    completedLessonIds: normalizeStringArray(raw.completedLessonIds),
    completedStoryIds: normalizeStringArray(raw.completedStoryIds),
    previewedLessonIds: normalizeStringArray(raw.previewedLessonIds),
    reviewedLessonIds: normalizeStringArray(raw.reviewedLessonIds),
    studyMinutesByDate: normalizeStudyMinutesMap(raw.studyMinutesByDate),
    lastBreakReminderAt:
      typeof raw.lastBreakReminderAt === 'string' ? raw.lastBreakReminderAt : null,
    dailyStudyMinutesGoal:
      typeof raw.dailyStudyMinutesGoal === 'number' &&
      Number.isFinite(raw.dailyStudyMinutesGoal) &&
      raw.dailyStudyMinutesGoal > 0
        ? Math.floor(raw.dailyStudyMinutesGoal)
        : 20,
    srsCards: normalizeSRSCards(raw.srsCards),
    dailyTasks,
    dailyDate: todayKey,
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : nowIso,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : nowIso,
  };
}

function normalizeSettings(raw: unknown): AppSettings {
  if (!isRecord(raw)) return { ...DEFAULT_SETTINGS };
  return {
    speechRate:
      typeof raw.speechRate === 'number' && raw.speechRate >= 0.5 && raw.speechRate <= 1.5
        ? raw.speechRate
        : DEFAULT_SETTINGS.speechRate,
    autoSpeak:
      typeof raw.autoSpeak === 'boolean' ? raw.autoSpeak : DEFAULT_SETTINGS.autoSpeak,
    soundEnabled:
      typeof raw.soundEnabled === 'boolean'
        ? raw.soundEnabled
        : DEFAULT_SETTINGS.soundEnabled,
  };
}

/**
 * 创建新的孩子学习档案。
 */
export function createChildProfile(
  input: {
    id?: string;
    name: string;
    avatar?: string;
    grade?: Grade;
    semester?: Semester;
  },
  now: Date = new Date(),
): ChildProfile {
  const id = input.id?.trim() || generateId('child');
  const todayKey = getLocalDateKey(now);
  const nowIso = now.toISOString();

  return {
    id,
    name: input.name.trim() || '小同学',
    avatar: input.avatar?.trim() || '🐼',
    grade: input.grade ?? 3,
    semester: input.semester ?? 1,
    xp: 0,
    gems: 0,
    streak: 0,
    lastStudyDate: null,
    completedLessonIds: [],
    completedStoryIds: [],
    previewedLessonIds: [],
    reviewedLessonIds: [],
    studyMinutesByDate: {},
    lastBreakReminderAt: null,
    dailyStudyMinutesGoal: 20,
    srsCards: {},
    dailyTasks: generateDailyTasks(todayKey, id),
    dailyDate: todayKey,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

/**
 * 创建默认应用状态（内置一个三年级上册默认档案）。
 */
export function createDefaultAppState(now: Date = new Date()): AppState {
  const defaultProfile = createChildProfile(
    { id: 'default-g3s1', name: '小明', avatar: '🐼', grade: 3, semester: 1 },
    now,
  );
  return {
    version: APP_STATE_VERSION,
    activeProfileId: defaultProfile.id,
    profiles: [defaultProfile],
    settings: { ...DEFAULT_SETTINGS },
  };
}

/**
 * 校验并归一化原始 AppState 对象。
 */
export function normalizeAppState(raw: unknown, now: Date = new Date()): AppState | null {
  if (!isRecord(raw) || !Array.isArray(raw.profiles)) {
    return null;
  }

  const profiles = raw.profiles
    .map((p) => normalizeProfile(p, now))
    .filter((p): p is ChildProfile => p !== null);

  if (profiles.length === 0) {
    return createDefaultAppState(now);
  }

  const rawActiveId = typeof raw.activeProfileId === 'string' ? raw.activeProfileId : null;
  const activeProfileId = profiles.some((p) => p.id === rawActiveId)
    ? rawActiveId
    : profiles[0].id;

  return {
    version: APP_STATE_VERSION,
    activeProfileId,
    profiles,
    settings: normalizeSettings(raw.settings),
  };
}

/**
 * 从 localStorage（或 Node 安全降级存储）读取应用状态；数据损坏时自动恢复默认状态。
 */
export function loadAppState(storage?: StorageLike, now: Date = new Date()): AppState {
  const target = resolveStorage(storage);
  try {
    const raw = target.getItem(STORAGE_KEY);
    if (!raw) {
      return createDefaultAppState(now);
    }
    const parsed: unknown = JSON.parse(raw);
    return normalizeAppState(parsed, now) ?? createDefaultAppState(now);
  } catch {
    return createDefaultAppState(now);
  }
}

/**
 * 安全写入应用状态到存储，永不因存储配额或 SSR 环境而抛异常。
 */
export function saveAppState(state: AppState, storage?: StorageLike): SaveResult {
  const target = resolveStorage(storage);
  try {
    const payload = JSON.stringify(state);
    target.setItem(STORAGE_KEY, payload);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : '保存失败',
    };
  }
}

/**
 * 新增孩子档案并自动切换为当前档案。
 */
export function addProfile(
  state: AppState,
  input: { name: string; avatar?: string; grade?: Grade; semester?: Semester },
  now: Date = new Date(),
): AppState {
  const profile = createChildProfile(input, now);
  return {
    ...state,
    activeProfileId: profile.id,
    profiles: [...state.profiles, profile],
  };
}

/**
 * 更新指定孩子档案。
 */
export function updateProfile(
  state: AppState,
  profileId: string,
  patch: Partial<Omit<ChildProfile, 'id' | 'createdAt'>>,
  now: Date = new Date(),
): AppState {
  const nowIso = now.toISOString();
  return {
    ...state,
    profiles: state.profiles.map((profile) =>
      profile.id === profileId
        ? { ...profile, ...patch, id: profile.id, updatedAt: nowIso }
        : profile,
    ),
  };
}

/**
 * 删除指定档案；至少保留 1 个默认档案避免界面无可用状态。
 */
export function deleteProfile(
  state: AppState,
  profileId: string,
  now: Date = new Date(),
): AppState {
  const remaining = state.profiles.filter((p) => p.id !== profileId);
  if (remaining.length === 0) {
    return createDefaultAppState(now);
  }
  const activeProfileId =
    state.activeProfileId === profileId ? remaining[0].id : state.activeProfileId;
  return {
    ...state,
    activeProfileId,
    profiles: remaining,
  };
}

/**
 * 切换当前激活档案。
 */
export function switchProfile(state: AppState, profileId: string): AppState {
  if (!state.profiles.some((p) => p.id === profileId)) {
    return state;
  }
  return {
    ...state,
    activeProfileId: profileId,
  };
}

/**
 * 导出 JSON 备份字符串。
 */
export function exportBackupJson(state: AppState, now: Date = new Date()): string {
  const payload: BackupPayload = {
    format: BACKUP_FORMAT,
    version: APP_STATE_VERSION,
    exportedAt: now.toISOString(),
    state,
  };
  return JSON.stringify(payload, null, 2);
}

/**
 * 解析并校验导入的 JSON 备份文件（同时兼容带包装 format 与直接 AppState 对象）。
 */
export function parseAndValidateBackup(
  rawJson: string,
  now: Date = new Date(),
): ParseBackupResult {
  if (!rawJson || !rawJson.trim()) {
    return { ok: false, error: '备份内容为空' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'JSON 格式错误，无法解析' };
  }

  if (!isRecord(parsed)) {
    return { ok: false, error: '备份格式不正确（根节点必须是对象）' };
  }

  let candidate: unknown = parsed;
  if ('format' in parsed) {
    if (parsed.format !== BACKUP_FORMAT) {
      return { ok: false, error: `不支持的备份格式：${String(parsed.format)}` };
    }
    candidate = parsed.state;
  }

  const normalized = normalizeAppState(candidate, now);
  if (!normalized) {
    return { ok: false, error: '备份中缺少有效的档案数据（profiles）' };
  }

  return { ok: true, state: normalized };
}

function mergeSRSCards(
  local: Record<string, SRSCard>,
  incoming: Record<string, SRSCard>,
): Record<string, SRSCard> {
  const merged: Record<string, SRSCard> = { ...local };
  for (const [id, inCard] of Object.entries(incoming)) {
    const locCard = merged[id];
    if (!locCard) {
      merged[id] = inCard;
      continue;
    }
    const locTime = Date.parse(locCard.lastReviewedAt) || 0;
    const inTime = Date.parse(inCard.lastReviewedAt) || 0;
    merged[id] = inTime >= locTime
      ? { ...inCard, wrongCount: Math.max(locCard.wrongCount, inCard.wrongCount) }
      : { ...locCard, wrongCount: Math.max(locCard.wrongCount, inCard.wrongCount) };
  }
  return merged;
}

function mergeStudyMinutes(
  local?: Record<string, number>,
  incoming?: Record<string, number>,
): Record<string, number> {
  const merged: Record<string, number> = { ...(local ?? {}) };
  for (const [dateKey, mins] of Object.entries(incoming ?? {})) {
    const existing = merged[dateKey] ?? 0;
    merged[dateKey] = Math.round(Math.max(existing, mins) * 10) / 10;
  }
  return merged;
}

function mergeTwoProfiles(
  local: ChildProfile,
  incoming: ChildProfile,
): ChildProfile {
  const locUpdated = Date.parse(local.updatedAt) || 0;
  const inUpdated = Date.parse(incoming.updatedAt) || 0;
  const base = inUpdated >= locUpdated ? incoming : local;
  const other = inUpdated >= locUpdated ? local : incoming;

  const locBreak = local.lastBreakReminderAt ? Date.parse(local.lastBreakReminderAt) || 0 : 0;
  const inBreak = incoming.lastBreakReminderAt ? Date.parse(incoming.lastBreakReminderAt) || 0 : 0;
  const lastBreakReminderAt =
    inBreak >= locBreak
      ? incoming.lastBreakReminderAt ?? local.lastBreakReminderAt ?? null
      : local.lastBreakReminderAt ?? incoming.lastBreakReminderAt ?? null;

  return {
    ...base,
    completedLessonIds: Array.from(
      new Set([...local.completedLessonIds, ...incoming.completedLessonIds]),
    ),
    completedStoryIds: Array.from(
      new Set([...local.completedStoryIds, ...incoming.completedStoryIds]),
    ),
    previewedLessonIds: Array.from(
      new Set([
        ...(local.previewedLessonIds ?? []),
        ...(incoming.previewedLessonIds ?? []),
      ]),
    ),
    reviewedLessonIds: Array.from(
      new Set([
        ...(local.reviewedLessonIds ?? []),
        ...(incoming.reviewedLessonIds ?? []),
      ]),
    ),
    studyMinutesByDate: mergeStudyMinutes(
      local.studyMinutesByDate,
      incoming.studyMinutesByDate,
    ),
    lastBreakReminderAt,
    dailyStudyMinutesGoal:
      base.dailyStudyMinutesGoal ?? other.dailyStudyMinutesGoal ?? 20,
    xp: Math.max(local.xp, incoming.xp),
    gems: Math.max(local.gems, incoming.gems),
    streak: Math.max(local.streak, incoming.streak),
    lastStudyDate:
      base.lastStudyDate && other.lastStudyDate
        ? base.lastStudyDate >= other.lastStudyDate
          ? base.lastStudyDate
          : other.lastStudyDate
        : base.lastStudyDate ?? other.lastStudyDate,
    srsCards: mergeSRSCards(local.srsCards, incoming.srsCards),
  };
}

/**
 * 合并当前状态与导入的备份状态，保留本地独有档案并对同 id 档案做安全并集合并。
 */
export function mergeAppStates(
  current: AppState,
  incoming: AppState,
): MergeResult {
  const map = new Map<string, ChildProfile>();
  for (const profile of current.profiles) {
    map.set(profile.id, profile);
  }

  let addedProfiles = 0;
  let mergedProfiles = 0;

  for (const inProfile of incoming.profiles) {
    const existing = map.get(inProfile.id);
    if (!existing) {
      map.set(inProfile.id, inProfile);
      addedProfiles += 1;
    } else {
      map.set(inProfile.id, mergeTwoProfiles(existing, inProfile));
      mergedProfiles += 1;
    }
  }

  const profiles = Array.from(map.values());
  const activeProfileId =
    current.activeProfileId && profiles.some((p) => p.id === current.activeProfileId)
      ? current.activeProfileId
      : profiles[0]?.id ?? null;

  return {
    state: {
      version: APP_STATE_VERSION,
      activeProfileId,
      profiles,
      settings: current.settings ?? incoming.settings ?? { ...DEFAULT_SETTINGS },
    },
    addedProfiles,
    mergedProfiles,
  };
}
