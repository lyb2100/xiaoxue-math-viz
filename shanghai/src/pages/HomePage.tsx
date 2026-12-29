import React from 'react';
import {
  ArrowRight,
  BookMarked,
  CheckCircle2,
  Clock,
  Compass,
  Flame,
  Gem,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import type { ChildProfile, Grade, Semester, Subject } from '../core/types';
import { getLocalDateKey } from '../core/economy';
import { getTodayStudyMinutes } from '../core/companion';
import { getSRSStats } from '../core/srs';
import {
  ALL_STORIES,
  MATH_VIZ_MAP,
  SUBJECT_META,
  SUBJECT_ORDER,
  getSubjectLessonProgress,
} from '../data';
import { speak } from '../lib/tts';
import { MascotCompanion } from '../components/MascotCompanion';
import { ProgressRing, SubjectIcon } from '../components/SubjectBadge';

export interface HomePageProps {
  profile: ChildProfile;
  onChangeGradeSemester: (grade: Grade, semester: Semester) => void;
  onOpenCourses: (subject: Subject) => void;
  onOpenLesson: (lessonId: string) => void;
  onOpenStories: () => void;
  onOpenLab: () => void;
  onOpenReview: () => void;
}

const SHORT_SUBTITLE: Record<Subject, string> = {
  chinese: '朗读 · 词句',
  math: '算理 · 实验',
  english: '拼读 · 对话',
  science: '观察 · 探究',
};

export function HomePage({
  profile,
  onChangeGradeSemester,
  onOpenCourses,
  onOpenStories,
  onOpenLab,
  onOpenReview,
}: HomePageProps) {
  const srsStats = getSRSStats(profile.srsCards);
  const todayKey = getLocalDateKey();
  const todayMinutes = Math.round(getTodayStudyMinutes(profile, todayKey));
  const goalMinutes = profile.dailyStudyMinutesGoal ?? 15;
  const isG3S1 = profile.grade === 3 && profile.semester === 1;
  const mappedMathCount = MATH_VIZ_MAP.mappings.filter((m) => m.status === 'mapped').length;
  const completedTasksCount = profile.dailyTasks.filter((t) => t.completed).length;

  const subjectProgressMap = SUBJECT_ORDER.reduce(
    (acc, subject) => {
      acc[subject] = getSubjectLessonProgress(
        subject,
        profile.completedLessonIds,
        profile.grade,
        profile.semester,
      );
      return acc;
    },
    {} as Record<Subject, { completed: number; total: number }>,
  );
  const totalLessonsInTerm = SUBJECT_ORDER.reduce(
    (sum, subject) => sum + subjectProgressMap[subject].total,
    0,
  );
  const semesterStoriesCount = ALL_STORIES.filter(
    (s) => s.grade === profile.grade && s.semester === profile.semester,
  ).length;

  const mascotMood =
    completedTasksCount >= 3 || profile.streak >= 3 ? 'happy' : 'idle';
  const greeting =
    completedTasksCount >= 3
      ? `哇，${profile.name}今天目标全完成啦！`
      : `嗨，${profile.name}！选一门课开始探索吧`;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Top: Mascot Greeting + Grade/Semester Pills + Focus Stats */}
      <section
        className="hero-banner"
        style={{
          padding: '12px 16px',
          gap: 10,
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: 0,
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 0, flex: '1 1 auto' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
            <MascotCompanion
              mood={mascotMood}
              size="sm"
              message={greeting}
              onSpeak={() => speak(greeting, { lang: 'zh-CN', rate: 1.0 })}
            />

            {/* Compact Status Chips */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 6,
                alignItems: 'center',
                justifyContent: 'flex-end',
              }}
            >
              <span
                className="stat-chip streak"
                style={{ padding: '6px 11px', fontSize: 13, borderRadius: 14 }}
              >
                <Flame size={15} />
                {profile.streak} 天
              </span>
              <span
                className="stat-chip gem"
                style={{ padding: '6px 11px', fontSize: 13, borderRadius: 14 }}
              >
                <Gem size={15} />
                {profile.gems}
              </span>
              <span
                className="stat-chip"
                style={{
                  padding: '6px 11px',
                  fontSize: 13,
                  borderRadius: 14,
                  background: '#e8f3ff',
                  color: '#1563bc',
                  borderColor: '#9dc7fa',
                }}
                title="今日专注时长"
              >
                <Clock size={15} />
                {todayMinutes}/{goalMinutes} 分
              </span>
            </div>
          </div>

          <div className="seg-row" style={{ gap: 5, flexWrap: 'wrap', alignItems: 'center' }}>
            {([1, 2, 3, 4, 5] as Grade[]).map((g) => (
              <button
                key={g}
                type="button"
                className={`seg-btn ${profile.grade === g ? 'active' : ''}`}
                style={{ padding: '5px 10px', fontSize: 12.5, whiteSpace: 'nowrap' }}
                onClick={() => onChangeGradeSemester(g, profile.semester)}
              >
                {g}年级
              </button>
            ))}
            <span style={{ width: 6, flexShrink: 0 }} />
            {([1, 2] as Semester[]).map((s) => (
              <button
                key={s}
                type="button"
                className={`seg-btn ${profile.semester === s ? 'active' : ''}`}
                style={{ padding: '5px 10px', fontSize: 12.5, whiteSpace: 'nowrap' }}
                onClick={() => onChangeGradeSemester(profile.grade, s)}
              >
                {s === 1 ? '上' : '下'}册
              </button>
            ))}
            {totalLessonsInTerm === 0 && !isG3S1 && (
              <button
                type="button"
                className="btn-3d btn-warning btn-3d-sm"
                style={{ padding: '4px 10px', fontSize: 12 }}
                onClick={() => onChangeGradeSemester(3, 1)}
              >
                切三上体验
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Middle: 4 Large Graphical Subject Candy Cards */}
      <section aria-label="四科学科入口">
        <div className="home-subjects-grid">
          {SUBJECT_ORDER.map((subject) => {
            const meta = SUBJECT_META[subject];
            const progress = subjectProgressMap[subject];
            const g3Progress = getSubjectLessonProgress(
              subject,
              profile.completedLessonIds,
              3,
              1,
            );
            const hasContent = progress.total > 0;
            const ringVal = hasContent ? progress.completed : g3Progress.completed;
            const ringMax = hasContent ? progress.total : Math.max(1, g3Progress.total);

            return (
              <button
                key={subject}
                type="button"
                className="card card-interactive"
                style={{
                  border: `3px solid ${meta.color}55`,
                  boxShadow: `0 5px 0 ${meta.color}30`,
                  background: `linear-gradient(165deg, #FFFFFF 0%, ${meta.colorSoft} 100%)`,
                  padding: '15px 14px',
                  borderRadius: 22,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  textAlign: 'center',
                  gap: 10,
                  cursor: 'pointer',
                  minHeight: 164,
                }}
                onClick={() => onOpenCourses(subject)}
              >
                <div
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <div
                    style={{
                      width: 50,
                      height: 50,
                      borderRadius: 16,
                      background: meta.color,
                      color: '#ffffff',
                      display: 'grid',
                      placeItems: 'center',
                      boxShadow: `0 4px 0 ${meta.colorDark}`,
                    }}
                  >
                    <SubjectIcon subject={subject} size={26} />
                  </div>
                  <ProgressRing
                    value={ringVal}
                    max={ringMax}
                    size={48}
                    strokeWidth={5.5}
                    color={meta.color}
                    label={hasContent ? `${progress.completed}/${progress.total}` : '待上'}
                  />
                </div>

                <div style={{ width: '100%', textAlign: 'left', marginTop: 2 }}>
                  <div style={{ fontSize: 21, fontWeight: 900, color: meta.colorDark, lineHeight: 1.15 }}>
                    {meta.name}
                  </div>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--ink-muted)', marginTop: 3 }}>
                    {SHORT_SUBTITLE[subject]}
                  </div>
                </div>

                <div
                  style={{
                    width: '100%',
                    marginTop: 'auto',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <span
                    className={`pill ${hasContent ? 'pill-done' : 'pill-pending'}`}
                    style={{ fontSize: 11 }}
                  >
                    {hasContent ? `${progress.total} 节微课` : '筹备中'}
                  </span>
                  <ArrowRight size={17} color={meta.colorDark} strokeWidth={2.8} />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Bottom: 3 Quick Action Cards */}
      <section className="home-actions-grid" aria-label="快捷学习入口">
        <button
          type="button"
          className="card card-interactive"
          onClick={onOpenReview}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 11,
            textAlign: 'left',
            cursor: 'pointer',
            padding: '13px 14px',
            borderRadius: 20,
            border: `2.5px solid ${srsStats.due > 0 ? '#f4b6ac' : '#a9dfc2'}`,
            background:
              srsStats.due > 0
                ? 'linear-gradient(135deg, #fff0ed 0%, #ffffff 100%)'
                : 'linear-gradient(135deg, #e8f8ef 0%, #ffffff 100%)',
          }}
        >
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 14,
              background: srsStats.due > 0 ? '#e24a3b' : '#20a464',
              color: '#fff',
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
            }}
          >
            <RotateCcw size={21} />
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: 15.5, fontWeight: 900, color: srsStats.due > 0 ? '#b53225' : '#147a48' }}>
              今日复习 {srsStats.due} 题
            </div>
            <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
              {srsStats.due > 0 ? '艾宾浩斯温和回炉' : '到期题目已清空'}
            </div>
          </div>
          <ArrowRight size={16} color={srsStats.due > 0 ? '#b53225' : '#147a48'} />
        </button>

        <button
          type="button"
          className="card card-interactive"
          onClick={onOpenStories}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 11,
            textAlign: 'left',
            cursor: 'pointer',
            padding: '13px 14px',
            borderRadius: 20,
            border: '2.5px solid #f5cb90',
            background: 'linear-gradient(135deg, #fff3e2 0%, #ffffff 100%)',
          }}
        >
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 14,
              background: '#f5931e',
              color: '#fff',
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
            }}
          >
            <BookMarked size={21} />
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: 15.5, fontWeight: 900, color: '#c66e08' }}>
              双语绘本故事
            </div>
            <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
              {semesterStoriesCount > 0
                ? `本学期 ${semesterStoriesCount} 篇 · 共 ${ALL_STORIES.length} 篇`
                : `共 ${ALL_STORIES.length} 篇中英伴读`}
            </div>
          </div>
          <ArrowRight size={16} color="#c66e08" />
        </button>

        <button
          type="button"
          className="card card-interactive"
          onClick={onOpenLab}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 11,
            textAlign: 'left',
            cursor: 'pointer',
            padding: '13px 14px',
            borderRadius: 20,
            border: '2.5px solid #9dc7fa',
            background: 'linear-gradient(135deg, #e8f3ff 0%, #ffffff 100%)',
          }}
        >
          <div
            style={{
              width: 44,
              height: 44,
              borderRadius: 14,
              background: '#2589f5',
              color: '#fff',
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
            }}
          >
            <Compass size={21} />
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: 15.5, fontWeight: 900, color: '#1563bc' }}>
              数学动手实验室
            </div>
            <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>
              {mappedMathCount} 个交互可视化模型
            </div>
          </div>
          <ArrowRight size={16} color="#1563bc" />
        </button>
      </section>

      {/* Compact Horizontal Capsule Strip: Today's 3 Small Goals */}
      <section
        className="card"
        style={{
          padding: '10px 14px',
          borderRadius: 18,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 8,
        }}
        aria-label="今日 3 个小目标"
      >
        <span
          style={{
            fontWeight: 900,
            fontSize: 14,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            marginRight: 4,
            whiteSpace: 'nowrap',
          }}
        >
          <Sparkles size={16} color="#bd8305" />
          今日小目标 {completedTasksCount}/{profile.dailyTasks.length}
        </span>

        <div
          style={{
            flex: 1,
            display: 'flex',
            flexWrap: 'wrap',
            gap: 8,
            minWidth: 220,
          }}
        >
          {profile.dailyTasks.map((task) => {
            const pct = Math.min(
              100,
              Math.round((task.progress / Math.max(1, task.target)) * 100),
            );
            return (
              <div
                key={task.id}
                style={{
                  flex: '1 1 180px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 12px',
                  borderRadius: 999,
                  border: `2px solid ${task.completed ? '#84d6ae' : 'var(--border)'}`,
                  background: task.completed ? 'var(--success-soft)' : 'var(--surface-warm)',
                  minWidth: 0,
                }}
              >
                {task.completed ? (
                  <CheckCircle2 size={16} color="#147a48" style={{ flexShrink: 0 }} />
                ) : (
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      background: '#2589f5',
                      flexShrink: 0,
                    }}
                  />
                )}
                <span
                  style={{
                    fontSize: 13,
                    fontWeight: 800,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {task.title}
                </span>
                <div
                  style={{
                    flex: 1,
                    minWidth: 36,
                    height: 6,
                    borderRadius: 999,
                    background: 'rgba(0,0,0,0.08)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${pct}%`,
                      height: '100%',
                      borderRadius: 999,
                      background: task.completed ? '#20a464' : '#2589f5',
                      transition: 'width 0.3s ease',
                    }}
                  />
                </div>
                <span style={{ fontSize: 11.5, fontWeight: 900, color: 'var(--ink-muted)', flexShrink: 0 }}>
                  {task.progress}/{task.target}
                </span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
