import test from 'node:test';
import assert from 'node:assert/strict';

import {
  DEFAULT_REVIEW_LIMIT,
  calculateNextIntervalDays,
  getDueCards,
  getSRSStats,
  recordCorrectAnswer,
  recordWrongAnswer,
} from '../srs.ts';
import {
  applyDailyTaskProgress,
  calculateAnswerReward,
  calculateLessonReward,
  calculateLevel,
  diffDateKeys,
  generateDailyTasks,
  getLocalDateKey,
  updateStreak,
} from '../economy.ts';
import {
  addProfile,
  createDefaultAppState,
  deleteProfile,
  exportBackupJson,
  loadAppState,
  mergeAppStates,
  parseAndValidateBackup,
  saveAppState,
  switchProfile,
  updateProfile,
} from '../storage.ts';
import { getTTSStatus, isTTSSupported, speak, stopTTS } from '../../lib/tts.ts';
import {
  explainQuestion,
  followUpQuestion,
  generateSimilarPractice,
  getAIConfig,
} from '../../lib/ai.ts';
import {
  addStudyMinutes,
  getGrowthMessage,
  getMemoryStages,
  getTodayStudyMinutes,
  shouldSuggestBreak,
} from '../companion.ts';

const DAY_MS = 24 * 60 * 60 * 1000;

test('SRS: records wrong answer, advances on correct, resets on wrong', () => {
  const t0 = Date.parse('2026-12-29T08:00:00.000Z');
  let cards = {};

  cards = recordWrongAnswer(
    cards,
    { questionId: 'm-1', subject: 'math', lessonId: 'math-l1', prompt: '3 × 4 = ?' },
    t0,
  );
  assert.equal(cards['m-1'].wrongCount, 1);
  assert.equal(cards['m-1'].streak, 0);
  assert.equal(cards['m-1'].intervalDays, 0);
  assert.equal(getDueCards(cards, t0).length, 1);

  // 答对 1 次 -> 延后 1 天
  cards = recordCorrectAnswer(cards, 'm-1', t0);
  assert.equal(cards['m-1'].streak, 1);
  assert.equal(cards['m-1'].intervalDays, 1);
  assert.equal(getDueCards(cards, t0).length, 0);
  assert.equal(getDueCards(cards, t0 + DAY_MS).length, 1);

  // 再次答对 -> 延后 2 天
  cards = recordCorrectAnswer(cards, 'm-1', t0 + DAY_MS);
  assert.equal(cards['m-1'].streak, 2);
  assert.equal(cards['m-1'].intervalDays, 2);

  // 答错 -> 重置回炉
  const tReset = t0 + 3 * DAY_MS;
  cards = recordWrongAnswer(cards, { questionId: 'm-1', subject: 'math' }, tReset);
  assert.equal(cards['m-1'].streak, 0);
  assert.equal(cards['m-1'].wrongCount, 2);
  assert.equal(cards['m-1'].intervalDays, 0);
  assert.equal(cards['m-1'].mastered, false);
  assert.equal(getDueCards(cards, tReset).length, 1);

  // 连续答对达到 mastered
  let now = tReset;
  for (let i = 0; i < 4; i += 1) {
    cards = recordCorrectAnswer(cards, 'm-1', now);
    now += calculateNextIntervalDays(cards['m-1'].streak) * DAY_MS;
  }
  assert.equal(cards['m-1'].mastered, true);
  assert.equal(getSRSStats(cards, now).mastered, 1);
});

test('SRS: due queue caps at 5 cards and orders by priority', () => {
  const t0 = Date.parse('2026-12-29T08:00:00.000Z');
  let cards = {};
  for (let i = 1; i <= 8; i += 1) {
    cards = recordWrongAnswer(
      cards,
      { questionId: `q-${i}`, subject: i % 2 === 0 ? 'math' : 'english' },
      t0 + i * 1000,
    );
  }
  // 让 q-3 多错一次
  cards = recordWrongAnswer(cards, { questionId: 'q-3', subject: 'english' }, t0 + 3000);

  const due = getDueCards(cards, t0 + 20000);
  assert.equal(due.length, DEFAULT_REVIEW_LIMIT);
  assert.equal(due.length, 5);
  assert.equal(due[0].questionId, 'q-1'); // 最早到期且 streak 相同

  const mathOnly = getDueCards(cards, t0 + 20000, 5, 'math');
  assert.ok(mathOnly.every((c) => c.subject === 'math'));
});

test('Economy: daily tasks are deterministic per YYYY-MM-DD and always length 3', () => {
  const a1 = generateDailyTasks('2026-12-29', 'child-1');
  const a2 = generateDailyTasks('2026-12-29', 'child-1');
  assert.equal(a1.length, 3);
  assert.deepEqual(a1, a2);

  const ids = new Set(a1.map((t) => t.id));
  assert.equal(ids.size, 3);

  const b = generateDailyTasks('2026-12-30', 'child-1');
  assert.equal(b.length, 3);
  assert.notEqual(
    a1.map((t) => t.title).join('|'),
    b.map((t) => t.title).join('|'),
  );
});

test('Economy: XP, level, combo rewards, streak, and task progress', () => {
  const rWrong = calculateAnswerReward({ isCorrect: false, combo: 4 });
  assert.equal(rWrong.gems, 0);
  assert.equal(rWrong.xp, 2);

  const rCombo5 = calculateAnswerReward({ isCorrect: true, combo: 5 });
  assert.ok(rCombo5.xp > 10);
  assert.ok(rCombo5.gems >= 3);

  const rLesson = calculateLessonReward({ correctCount: 5, totalCount: 5, streak: 4 });
  assert.ok(rLesson.xp >= 50);
  assert.equal(rLesson.gems, 6);

  assert.equal(calculateLevel(0).level, 1);
  assert.equal(calculateLevel(100).level, 2);
  assert.equal(calculateLevel(300).level, 3);

  assert.equal(diffDateKeys('2026-12-28', '2026-12-29'), 1);
  const s1 = updateStreak(null, 0, '2026-12-29');
  assert.equal(s1.streak, 1);
  const sSame = updateStreak('2026-12-29', 3, '2026-12-29');
  assert.equal(sSame.streak, 3);
  assert.equal(sSame.incremented, false);
  const sNext = updateStreak('2026-12-29', 3, '2026-12-30');
  assert.equal(sNext.streak, 4);
  assert.equal(sNext.incremented, true);
  const sBroken = updateStreak('2026-12-20', 5, '2026-12-29');
  assert.equal(sBroken.streak, 1);
  assert.equal(sBroken.broken, true);

  assert.match(getLocalDateKey(new Date(2026, 11, 29)), /^2026-12-29$/);

  const tasks = [
    {
      id: 't1',
      date: '2026-12-29',
      title: '完成 1 节微课',
      description: '',
      kind: 'lesson',
      target: 1,
      progress: 0,
      completed: false,
      rewardXp: 30,
      rewardGems: 5,
    },
  ];
  const progress = applyDailyTaskProgress(tasks, { kind: 'lesson', amount: 1 });
  assert.equal(progress.tasks[0].completed, true);
  assert.equal(progress.newlyCompleted.length, 1);
  assert.equal(progress.reward.xp, 30);
});

test('Storage: Node fallback, corrupted JSON recovery, profile CRUD, backup export/import/merge', () => {
  const mem = new Map();
  const mockStorage = {
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => mem.set(k, v),
    removeItem: (k) => mem.delete(k),
  };

  // 无数据时返回默认状态
  const initial = loadAppState(mockStorage);
  assert.equal(initial.profiles.length, 1);

  // 损坏 JSON 安全恢复
  mockStorage.setItem('huxiaoban:app-state:v1', '{broken-json');
  const recovered = loadAppState(mockStorage);
  assert.equal(recovered.profiles.length, 1);

  // 多档案 CRUD
  let state = addProfile(initial, { name: '小红', grade: 4, semester: 2 });
  assert.equal(state.profiles.length, 2);
  const secondId = state.activeProfileId;
  state = updateProfile(state, secondId, { xp: 120, gems: 25, completedLessonIds: ['l-1'] });
  assert.equal(saveAppState(state, mockStorage).ok, true);

  const reloaded = loadAppState(mockStorage);
  assert.equal(reloaded.profiles.length, 2);
  assert.equal(reloaded.profiles[1].xp, 120);

  // 导出 & 校验导入
  const json = exportBackupJson(reloaded);
  const parsed = parseAndValidateBackup(json);
  assert.equal(parsed.ok, true);

  assert.equal(parseAndValidateBackup('not-json').ok, false);
  assert.equal(parseAndValidateBackup(JSON.stringify({ format: 'other' })).ok, false);
  assert.equal(parseAndValidateBackup(JSON.stringify({ version: 1 })).ok, false);

  // 合并备份（保留本地新增档案、取更大 XP/宝石、并集 completedLessonIds）
  const localOnly = addProfile(
    switchProfile(state, state.profiles[0].id),
    { name: '小华', grade: 2, semester: 1 },
  );
  const incoming = updateProfile(parsed.state, secondId, {
    xp: 200,
    completedLessonIds: ['l-1', 'l-2'],
  });
  const merged = mergeAppStates(localOnly, incoming);
  assert.equal(merged.state.profiles.length, 3);
  const mergedSecond = merged.state.profiles.find((p) => p.id === secondId);
  assert.equal(mergedSecond.xp, 200);
  assert.deepEqual(mergedSecond.completedLessonIds.sort(), ['l-1', 'l-2']);

  // 删除全部档案时自动保底创建 1 个默认档案
  let trimmed = deleteProfile(state, secondId);
  trimmed = deleteProfile(trimmed, trimmed.profiles[0].id);
  assert.equal(trimmed.profiles.length, 1);
});

test('TTS & AI: Node safe fallback without throwing', async () => {
  assert.equal(isTTSSupported(), false);
  assert.equal(getTTSStatus().supported, false);
  const speakRes = speak('你好，上海');
  assert.equal(speakRes.ok, false);
  assert.equal(speakRes.reason, 'unsupported');
  assert.doesNotThrow(() => stopTTS());

  const cfg = getAIConfig();
  assert.equal(cfg.mode, 'local');
  assert.equal(cfg.endpoint, null);

  const sampleQuestion = {
    id: 'q-ai-1',
    type: 'single_choice',
    prompt: '12 × 3 等于多少？',
    options: ['30', '36', '39'],
    answer: '36',
    explanation: '10×3=30，2×3=6，30+6=36。',
  };

  const exp = await explainQuestion({
    subject: 'math',
    question: sampleQuestion,
    userAnswer: '30',
  });
  assert.equal(exp.mode, 'local');
  assert.ok(exp.reply.includes('36'));

  const follow = await followUpQuestion({
    subject: 'math',
    question: sampleQuestion,
    userQuestion: '为什么不是 30？',
  });
  assert.equal(follow.mode, 'local');
  assert.ok(follow.reply.includes('36'));

  const sim = await generateSimilarPractice({
    subject: 'math',
    question: sampleQuestion,
  });
  assert.equal(sim.mode, 'local');
  assert.ok(sim.reply.length > 0);
});

test('Companion: growth messages stay within 18 chars across all moods', () => {
  const moods = ['idle', 'happy', 'thinking', 'encourage', 'rest'];
  for (const mood of moods) {
    for (let seed = 0; seed < 8; seed += 1) {
      const msg = getGrowthMessage(mood, { seed });
      assert.equal(typeof msg, 'string');
      assert.ok(msg.length > 0 && msg.length <= 18, `mood=${mood} len=${msg.length}: ${msg}`);
    }
  }
});

test('Companion: 15-minute break reminder triggers properly', () => {
  assert.equal(shouldSuggestBreak(0), false);
  assert.equal(shouldSuggestBreak(899), false);
  assert.equal(shouldSuggestBreak(900), true);
  assert.equal(shouldSuggestBreak(1200, 900), false);
  assert.equal(shouldSuggestBreak(1800, 900), true);
  assert.equal(shouldSuggestBreak(300, 0, 300), true);
});

test('Companion: Ebbinghaus 5-stage memory mapping', () => {
  const empty = getMemoryStages({});
  assert.equal(empty.length, 5);
  assert.deepEqual(
    empty.map((s) => s.label),
    ['Day 1', 'Day 3', 'Day 7', 'Day 14', 'Day 30+'],
  );
  assert.ok(empty.every((s) => s.count === 0 && s.percent === 0));

  const base = {
    subject: 'math',
    wrongCount: 1,
    streak: 1,
    easeFactor: 2.5,
    lastReviewedAt: '2026-12-29T00:00:00.000Z',
    nextReviewAt: '2026-12-30T00:00:00.000Z',
  };
  const cards = {
    a: { ...base, questionId: 'a', intervalDays: 0 },
    b: { ...base, questionId: 'b', intervalDays: 1 },
    c: { ...base, questionId: 'c', intervalDays: 3 },
    d: { ...base, questionId: 'd', intervalDays: 7 },
    e: { ...base, questionId: 'e', intervalDays: 14 },
    f: { ...base, questionId: 'f', intervalDays: 30 },
  };
  const stages = getMemoryStages(cards);
  assert.deepEqual(
    stages.map((s) => s.count),
    [2, 1, 1, 1, 1],
  );
  assert.equal(stages[0].percent, 33);
  assert.equal(stages[4].percent, 17);
});

test('Companion: study minutes tracking and legacy storage upgrade', () => {
  const baseState = createDefaultAppState();
  let profile = baseState.profiles[0];
  assert.equal(getTodayStudyMinutes(profile, '2026-12-29'), 0);

  profile = addStudyMinutes(profile, '2026-12-29', 5.5);
  profile = addStudyMinutes(profile, '2026-12-29', 4.5);
  assert.equal(getTodayStudyMinutes(profile, '2026-12-29'), 10);
  assert.equal(getTodayStudyMinutes(profile, '2026-12-30'), 0);

  // 旧版存档无 companion 字段时应无缝补齐
  const legacyRaw = JSON.stringify({
    version: 1,
    activeProfileId: 'legacy-1',
    profiles: [
      {
        id: 'legacy-1',
        name: '小乐',
        avatar: '🐼',
        grade: 2,
        semester: 1,
        xp: 50,
        gems: 10,
        streak: 2,
        lastStudyDate: '2026-12-28',
        completedLessonIds: ['l-old'],
        completedStoryIds: [],
        srsCards: {},
        dailyTasks: [],
        dailyDate: '2026-12-28',
        createdAt: '2026-12-01T00:00:00.000Z',
        updatedAt: '2026-12-28T00:00:00.000Z',
      },
    ],
  });
  const mem = new Map([['huxiaoban:app-state:v1', legacyRaw]]);
  const loaded = loadAppState({
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => mem.set(k, v),
    removeItem: (k) => mem.delete(k),
  });
  const migrated = loaded.profiles[0];
  assert.deepEqual(migrated.previewedLessonIds, []);
  assert.deepEqual(migrated.reviewedLessonIds, []);
  assert.deepEqual(migrated.studyMinutesByDate, {});
  assert.equal(migrated.lastBreakReminderAt, null);
  assert.equal(migrated.dailyStudyMinutesGoal, 20);
});
