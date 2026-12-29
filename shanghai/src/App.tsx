import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookMarked,
  Compass,
  Flame,
  Gem,
  Home,
  Map as MapIcon,
  RotateCcw,
  Sparkles,
  User,
} from 'lucide-react';
import type {
  AppState,
  EconomyReward,
  Grade,
  Question,
  Semester,
  Subject,
} from './core/types';
import {
  DEFAULT_SETTINGS,
  addProfile,
  deleteProfile,
  loadAppState,
  saveAppState,
  switchProfile,
  updateProfile,
} from './core/storage';
import {
  applyDailyTaskProgress,
  calculateAnswerReward,
  getLocalDateKey,
  updateStreak,
  type DailyTaskEvent,
} from './core/economy';
import {
  addStudyMinutes,
  getGrowthMessage,
  shouldSuggestBreak,
} from './core/companion';
import { getSRSStats, recordSRSReview } from './core/srs';
import { MascotCompanion } from './components/MascotCompanion';
import { HomePage } from './pages/HomePage';
import { CourseMapPage } from './pages/CourseMapPage';
import { LessonRunnerPage } from './pages/LessonRunnerPage';
import { StoriesPage } from './pages/StoriesPage';
import { MathLabPage } from './pages/MathLabPage';
import { ReviewCenterPage } from './pages/ReviewCenterPage';
import { ProfilePage } from './pages/ProfilePage';

type Route =
  | { name: 'home' }
  | { name: 'courses'; subject: Subject }
  | { name: 'lesson'; lessonId: string }
  | { name: 'stories'; storyId?: string }
  | { name: 'lab' }
  | { name: 'review' }
  | { name: 'profile' };

const SUBJECTS: Subject[] = ['chinese', 'math', 'english', 'science'];
const BREAK_INTERVAL_SECONDS = 900; // 15 分钟温和护眼提醒

function parseHashRoute(hash: string): Route {
  const clean = hash.replace(/^#/, '') || '/';
  const parts = clean.split('/').filter(Boolean);
  if (parts.length === 0) return { name: 'home' };
  const [first, second] = parts;
  if (first === 'courses') {
    const subj = SUBJECTS.includes(second as Subject) ? (second as Subject) : 'math';
    return { name: 'courses', subject: subj };
  }
  if (first === 'lesson' && second) {
    return { name: 'lesson', lessonId: decodeURIComponent(second) };
  }
  if (first === 'stories') {
    return { name: 'stories', storyId: second ? decodeURIComponent(second) : undefined };
  }
  if (first === 'lab') return { name: 'lab' };
  if (first === 'review') return { name: 'review' };
  if (first === 'profile') return { name: 'profile' };
  return { name: 'home' };
}

function routeToHash(route: Route): string {
  switch (route.name) {
    case 'home':
      return '#/';
    case 'courses':
      return `#/courses/${route.subject}`;
    case 'lesson':
      return `#/lesson/${encodeURIComponent(route.lessonId)}`;
    case 'stories':
      return route.storyId
        ? `#/stories/${encodeURIComponent(route.storyId)}`
        : '#/stories';
    case 'lab':
      return '#/lab';
    case 'review':
      return '#/review';
    case 'profile':
      return '#/profile';
  }
}

interface ToastItem {
  id: number;
  text: string;
}

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [route, setRoute] = useState<Route>(() =>
    parseHashRoute(typeof window !== 'undefined' ? window.location.hash : '#/'),
  );
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  // 前台专注计时器状态（用于今日专注分钟记录与 15 分钟护眼提醒）
  const [sessionSeconds, setSessionSeconds] = useState(0);
  const [lastBreakAtSeconds, setLastBreakAtSeconds] = useState(0);
  const [breakBannerDismissed, setBreakBannerDismissed] = useState(false);
  const [isAnsweringMoment, setIsAnsweringMoment] = useState(false);
  const pendingSecondsRef = useRef(0);

  const pushToast = useCallback((text: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { id, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  }, []);

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute(window.location.hash));
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((next: Route) => {
    setRoute(next);
    const hash = routeToHash(next);
    if (window.location.hash !== hash) {
      window.location.hash = hash;
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const activeProfile = useMemo(
    () =>
      state.profiles.find((p) => p.id === state.activeProfileId) ??
      state.profiles[0],
    [state.profiles, state.activeProfileId],
  );

  const speechRate = state.settings?.speechRate ?? DEFAULT_SETTINGS.speechRate;
  const dueCount = useMemo(
    () => getSRSStats(activeProfile.srsCards).due,
    [activeProfile.srsCards],
  );

  const handleAddStudyMinutes = useCallback((mins: number) => {
    if (!Number.isFinite(mins) || mins <= 0) return;
    const todayKey = getLocalDateKey();
    setState((prev) => {
      const profile =
        prev.profiles.find((p) => p.id === prev.activeProfileId) ??
        prev.profiles[0];
      const nextProfile = addStudyMinutes(profile, todayKey, mins);
      return updateProfile(prev, profile.id, {
        studyMinutesByDate: nextProfile.studyMinutesByDate,
      });
    });
  }, []);

  const handleMarkPreviewed = useCallback((lessonId: string) => {
    if (!lessonId) return;
    setState((prev) => {
      const profile =
        prev.profiles.find((p) => p.id === prev.activeProfileId) ??
        prev.profiles[0];
      const current = profile.previewedLessonIds ?? [];
      if (current.includes(lessonId)) return prev;
      return updateProfile(prev, profile.id, {
        previewedLessonIds: [...current, lessonId],
      });
    });
  }, []);

  const handleMarkReviewed = useCallback((lessonId: string) => {
    if (!lessonId) return;
    setState((prev) => {
      const profile =
        prev.profiles.find((p) => p.id === prev.activeProfileId) ??
        prev.profiles[0];
      const current = profile.reviewedLessonIds ?? [];
      if (current.includes(lessonId)) return prev;
      return updateProfile(prev, profile.id, {
        reviewedLessonIds: [...current, lessonId],
      });
    });
  }, []);

  // 轻量前台专注计时器：仅页面可见时每秒累加，满 60 秒写入今日专注时长
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      setSessionSeconds((s) => s + 1);
      pendingSecondsRef.current += 1;
      if (pendingSecondsRef.current >= 60) {
        pendingSecondsRef.current -= 60;
        handleAddStudyMinutes(1);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [handleAddStudyMinutes]);

  const showBreakReminder =
    !breakBannerDismissed &&
    !isAnsweringMoment &&
    shouldSuggestBreak(sessionSeconds, lastBreakAtSeconds, BREAK_INTERVAL_SECONDS);

  const handleDismissBreak = useCallback(
    (snoozeSeconds = 0) => {
      const nextBaseline =
        snoozeSeconds > 0
          ? Math.max(0, sessionSeconds - (BREAK_INTERVAL_SECONDS - snoozeSeconds))
          : sessionSeconds;
      setLastBreakAtSeconds(nextBaseline);
      setBreakBannerDismissed(false);
      setState((prev) => {
        const profile =
          prev.profiles.find((p) => p.id === prev.activeProfileId) ??
          prev.profiles[0];
        return updateProfile(prev, profile.id, {
          lastBreakReminderAt: new Date().toISOString(),
        });
      });
    },
    [sessionSeconds],
  );

  const applyEventsToActive = useCallback(
    (events: DailyTaskEvent[], extraXp = 0, extraGems = 0, touchStreak = false) => {
      const newlyCompletedTitles: string[] = [];
      setState((prev) => {
        const profile =
          prev.profiles.find((p) => p.id === prev.activeProfileId) ??
          prev.profiles[0];
        let tasks = profile.dailyTasks;
        let rewardXp = extraXp;
        let rewardGems = extraGems;
        for (const ev of events) {
          const res = applyDailyTaskProgress(tasks, ev);
          tasks = res.tasks;
          rewardXp += res.reward.xp;
          rewardGems += res.reward.gems;
          newlyCompletedTitles.push(...res.newlyCompleted.map((t) => t.title));
        }
        const streakInfo = touchStreak
          ? updateStreak(profile.lastStudyDate, profile.streak)
          : { streak: profile.streak, lastStudyDate: profile.lastStudyDate };
        return updateProfile(prev, profile.id, {
          dailyTasks: tasks,
          xp: profile.xp + rewardXp,
          gems: profile.gems + rewardGems,
          streak: streakInfo.streak,
          lastStudyDate: streakInfo.lastStudyDate,
        });
      });
      if (newlyCompletedTitles.length > 0) {
        pushToast(`🎯 今日任务达成：${newlyCompletedTitles.join('、')}`);
      }
    },
    [pushToast],
  );

  const handleChangeSpeechRate = useCallback((rate: number) => {
    setState((prev) => ({
      ...prev,
      settings: {
        ...(prev.settings ?? DEFAULT_SETTINGS),
        speechRate: rate,
      },
    }));
  }, []);

  const handleChangeGradeSemester = useCallback(
    (grade: Grade, semester: Semester) => {
      setState((prev) =>
        updateProfile(prev, activeProfile.id, { grade, semester }),
      );
    },
    [activeProfile.id],
  );

  const handleRecordAnswer = useCallback(
    (params: {
      question: Question;
      subject: Subject;
      lessonId?: string;
      storyId?: string;
      isCorrect: boolean;
      combo: number;
      isReview?: boolean;
    }): EconomyReward => {
      const reward = calculateAnswerReward({
        isCorrect: params.isCorrect,
        combo: params.combo,
        isReview: params.isReview,
      });

      const newlyCompleted: string[] = [];
      setState((prev) => {
        const profile =
          prev.profiles.find((p) => p.id === prev.activeProfileId) ??
          prev.profiles[0];
        const nextCards = recordSRSReview(
          profile.srsCards,
          {
            questionId: params.question.id,
            subject: params.subject,
            lessonId: params.lessonId,
            storyId: params.storyId,
            prompt: params.question.prompt,
          },
          params.isCorrect,
        );

        let tasks = profile.dailyTasks;
        let bonusXp = 0;
        let bonusGems = 0;
        if (params.isCorrect) {
          const evRes = applyDailyTaskProgress(tasks, {
            kind: params.isReview ? 'review' : 'quiz',
            subject: params.subject,
            amount: 1,
          });
          tasks = evRes.tasks;
          bonusXp += evRes.reward.xp;
          bonusGems += evRes.reward.gems;
          newlyCompleted.push(...evRes.newlyCompleted.map((t) => t.title));
        }

        const streakInfo = updateStreak(profile.lastStudyDate, profile.streak);
        return updateProfile(prev, profile.id, {
          srsCards: nextCards,
          dailyTasks: tasks,
          xp: profile.xp + reward.xp + bonusXp,
          gems: profile.gems + reward.gems + bonusGems,
          streak: streakInfo.streak,
          lastStudyDate: streakInfo.lastStudyDate,
        });
      });

      if (newlyCompleted.length > 0) {
        pushToast(`🎯 今日任务达成：${newlyCompleted.join('、')}`);
      } else if (params.isCorrect && reward.gems > 1) {
        pushToast(`🔥 ${reward.reason}！+${reward.xp} XP · +${reward.gems} 💎`);
      }

      return reward;
    },
    [pushToast],
  );

  const handleCompleteLesson = useCallback(
    (params: { lessonId: string; subject: Subject; reward: EconomyReward }) => {
      const newlyCompleted: string[] = [];
      setState((prev) => {
        const profile =
          prev.profiles.find((p) => p.id === prev.activeProfileId) ??
          prev.profiles[0];
        const completedLessonIds = profile.completedLessonIds.includes(params.lessonId)
          ? profile.completedLessonIds
          : [...profile.completedLessonIds, params.lessonId];

        const evRes = applyDailyTaskProgress(profile.dailyTasks, {
          kind: 'lesson',
          subject: params.subject,
          amount: 1,
        });
        newlyCompleted.push(...evRes.newlyCompleted.map((t) => t.title));
        const streakInfo = updateStreak(profile.lastStudyDate, profile.streak);

        return updateProfile(prev, profile.id, {
          completedLessonIds,
          dailyTasks: evRes.tasks,
          xp: profile.xp + params.reward.xp + evRes.reward.xp,
          gems: profile.gems + params.reward.gems + evRes.reward.gems,
          streak: streakInfo.streak,
          lastStudyDate: streakInfo.lastStudyDate,
        });
      });
      pushToast(`🎉 微课通关！+${params.reward.xp} XP · +${params.reward.gems} 💎`);
      if (newlyCompleted.length > 0) {
        pushToast(`🎯 今日任务达成：${newlyCompleted.join('、')}`);
      }
    },
    [pushToast],
  );

  const handleCompleteStory = useCallback(
    (storyId: string, subject: Subject, stars: number) => {
      const extraXp = stars * 10;
      const extraGems = stars >= 3 ? 4 : 2;
      setState((prev) => {
        const profile =
          prev.profiles.find((p) => p.id === prev.activeProfileId) ??
          prev.profiles[0];
        const completedStoryIds = profile.completedStoryIds.includes(storyId)
          ? profile.completedStoryIds
          : [...profile.completedStoryIds, storyId];
        const evRes = applyDailyTaskProgress(profile.dailyTasks, {
          kind: 'story',
          subject,
          amount: 1,
        });
        const streakInfo = updateStreak(profile.lastStudyDate, profile.streak);
        return updateProfile(prev, profile.id, {
          completedStoryIds,
          dailyTasks: evRes.tasks,
          xp: profile.xp + extraXp + evRes.reward.xp,
          gems: profile.gems + extraGems + evRes.reward.gems,
          streak: streakInfo.streak,
          lastStudyDate: streakInfo.lastStudyDate,
        });
      });
      pushToast(`⭐ 故事完成（${stars} 星）！+${extraXp} XP · +${extraGems} 💎`);
    },
    [pushToast],
  );

  const navItems: Array<{
    id: Route['name'];
    label: string;
    icon: React.ReactNode;
    badge?: number;
    target: Route;
  }> = [
    { id: 'home', label: '首页', icon: <Home size={19} />, target: { name: 'home' } },
    {
      id: 'courses',
      label: '课程',
      icon: <MapIcon size={19} />,
      target: { name: 'courses', subject: 'math' },
    },
    {
      id: 'stories',
      label: '故事',
      icon: <BookMarked size={19} />,
      target: { name: 'stories' },
    },
    {
      id: 'lab',
      label: '实验室',
      icon: <Compass size={19} />,
      target: { name: 'lab' },
    },
    {
      id: 'review',
      label: '复习',
      icon: <RotateCcw size={19} />,
      badge: dueCount > 0 ? dueCount : undefined,
      target: { name: 'review' },
    },
  ];

  const isNavActive = (id: Route['name']) =>
    route.name === id || (id === 'courses' && route.name === 'lesson');

  const breakOverlay = showBreakReminder ? (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 95,
        background: 'rgba(34, 28, 20, 0.42)',
        backdropFilter: 'blur(4px)',
        display: 'grid',
        placeItems: 'center',
        padding: 16,
      }}
      role="dialog"
      aria-modal="true"
      aria-label="护眼休息提醒"
    >
      <div
        className="card"
        style={{
          maxWidth: 460,
          width: '100%',
          textAlign: 'center',
          padding: '24px 22px',
          border: '3px solid #a78bfa',
          background: 'linear-gradient(180deg, #faf7ff 0%, #fffdf8 100%)',
          boxShadow: '0 14px 36px rgba(60, 40, 120, 0.18)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 10 }}>
          <MascotCompanion
            mood="rest"
            size="md"
            message={getGrowthMessage('rest', {
              minutes: Math.floor(sessionSeconds / 60),
            })}
          />
        </div>
        <h2 style={{ margin: '6px 0 6px', fontSize: 22, fontWeight: 900, color: '#4c1d95' }}>
          护眼小休息时间到啦
        </h2>
        <p className="muted" style={{ margin: '0 0 18px', fontSize: 14.5 }}>
          已经专注学习 {Math.max(1, Math.floor(sessionSeconds / 60))} 分钟啦，抬头看看远处 20 秒、喝口水伸个懒腰吧～
        </p>
        <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 10 }}>
          <button
            type="button"
            className="btn-3d btn-primary btn-touch-lg"
            onClick={() => handleDismissBreak(0)}
          >
            歇好啦，继续学
          </button>
          <button
            type="button"
            className="btn-3d btn-ghost btn-touch-lg"
            onClick={() => handleDismissBreak(300)}
          >
            再学 5 分钟
          </button>
        </div>
      </div>
    </div>
  ) : null;

  const toastLayer = (
    <div className="toast-container" aria-live="polite">
      {toasts.map((toast) => (
        <div key={toast.id} className="toast">
          {toast.text}
        </div>
      ))}
    </div>
  );

  // 课时学习舱使用 iPad 100dvh 固定视口独占全屏，避免双层滚动条
  if (route.name === 'lesson') {
    return (
      <>
        <LessonRunnerPage
          lessonId={route.lessonId}
          speechRate={speechRate}
          streak={activeProfile.streak}
          sessionSeconds={sessionSeconds}
          onChangeSpeechRate={handleChangeSpeechRate}
          onBack={(subject) =>
            navigate({ name: 'courses', subject: subject ?? 'math' })
          }
          onOpenLesson={(lessonId) => navigate({ name: 'lesson', lessonId })}
          onRecordAnswer={handleRecordAnswer}
          onCompleteLesson={handleCompleteLesson}
          onMarkPreviewed={handleMarkPreviewed}
          onMarkReviewed={handleMarkReviewed}
          onAddStudyMinutes={handleAddStudyMinutes}
          onAnswerMomentChange={setIsAnsweringMoment}
          onTrackSpeaking={(subject) =>
            applyEventsToActive([{ kind: 'speaking', subject }], 2, 0, false)
          }
          onTrackMathViz={() =>
            applyEventsToActive([{ kind: 'math_viz', subject: 'math' }], 5, 0, true)
          }
        />
        {breakOverlay}
        {toastLayer}
      </>
    );
  }

  return (
    <div className="app-shell">
      {/* Desktop Sidebar */}
      <aside className="sidebar">
        <div className="brand-box" onClick={() => navigate({ name: 'home' })}>
          <div className="brand-logo">🎓</div>
          <div>
            <div className="brand-title">沪小伴</div>
            <div className="brand-sub">上海五四制 · 全科 AI</div>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="主导航">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${isNavActive(item.id) ? 'active' : ''}`}
              onClick={() => navigate(item.target)}
            >
              {item.icon}
              <span>{item.label}</span>
              {item.badge !== undefined && (
                <span className="nav-badge">{item.badge}</span>
              )}
            </button>
          ))}
          <button
            type="button"
            className={`nav-item ${route.name === 'profile' ? 'active' : ''}`}
            onClick={() => navigate({ name: 'profile' })}
          >
            <User size={19} />
            <span>档案与设置</span>
          </button>
        </nav>

        <div className="sidebar-footer">
          <button
            type="button"
            className="profile-mini-btn"
            onClick={() => navigate({ name: 'profile' })}
          >
            <div className="avatar-circle">{activeProfile.avatar}</div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 800, fontSize: 14, lineHeight: 1.2 }}>
                {activeProfile.name}
              </div>
              <div className="muted" style={{ fontSize: 11.5 }}>
                {activeProfile.grade}年级{activeProfile.semester === 1 ? '上' : '下'}册
              </div>
            </div>
          </button>
          <a href="../目录.html" className="back-catalog-link">
            <ArrowLeft size={14} />
            返回看数学总目录
          </a>
        </div>
      </aside>

      {/* Main Content */}
      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <div className="mobile-brand" onClick={() => navigate({ name: 'home' })}>
              <span style={{ fontSize: 20 }}>🎓</span>
              <span>沪小伴</span>
            </div>
            <span className="pill pill-muted" style={{ display: 'inline-flex' }}>
              {activeProfile.grade}年级{activeProfile.semester === 1 ? '上' : '下'}册
            </span>
          </div>

          <div className="topbar-stats">
            <span className="stat-chip xp" title="经验值">
              <Sparkles size={14} />
              {activeProfile.xp} XP
            </span>
            <span className="stat-chip streak" title="连续学习天数">
              <Flame size={14} />
              {activeProfile.streak}天
            </span>
            <span className="stat-chip gem" title="宝石">
              <Gem size={14} />
              {activeProfile.gems}
            </span>
            <button
              type="button"
              className="mobile-profile-btn"
              onClick={() => navigate({ name: 'profile' })}
              aria-label="档案与设置"
            >
              <span style={{ fontSize: 16 }}>{activeProfile.avatar}</span>
              <span>我的</span>
            </button>
          </div>
        </header>

        <main className="content-container">
          {route.name === 'home' && (
            <HomePage
              profile={activeProfile}
              onChangeGradeSemester={handleChangeGradeSemester}
              onOpenCourses={(subject) => navigate({ name: 'courses', subject })}
              onOpenLesson={(lessonId) => navigate({ name: 'lesson', lessonId })}
              onOpenStories={() => navigate({ name: 'stories' })}
              onOpenLab={() => navigate({ name: 'lab' })}
              onOpenReview={() => navigate({ name: 'review' })}
            />
          )}

          {route.name === 'courses' && (
            <CourseMapPage
              profile={activeProfile}
              subject={route.subject}
              onChangeSubject={(subject) => navigate({ name: 'courses', subject })}
              onChangeGradeSemester={handleChangeGradeSemester}
              onOpenLesson={(lessonId) => navigate({ name: 'lesson', lessonId })}
              onTrackMathViz={() =>
                applyEventsToActive([{ kind: 'math_viz', subject: 'math' }], 5, 0, true)
              }
            />
          )}

          {route.name === 'stories' && (
            <StoriesPage
              profile={activeProfile}
              selectedStoryId={route.storyId}
              speechRate={speechRate}
              onChangeSpeechRate={handleChangeSpeechRate}
              onSelectStory={(storyId) => navigate({ name: 'stories', storyId })}
              onCompleteStory={handleCompleteStory}
              onTrackSpeaking={(subject) =>
                applyEventsToActive([{ kind: 'speaking', subject }], 2, 0, false)
              }
            />
          )}

          {route.name === 'lab' && (
            <MathLabPage
              onTrackMathViz={() =>
                applyEventsToActive([{ kind: 'math_viz', subject: 'math' }], 5, 0, true)
              }
            />
          )}

          {route.name === 'review' && (
            <ReviewCenterPage
              profile={activeProfile}
              speechRate={speechRate}
              onChangeSpeechRate={handleChangeSpeechRate}
              onReviewAnswer={(params) =>
                handleRecordAnswer({ ...params, isReview: true })
              }
              onGoCourses={() => navigate({ name: 'courses', subject: 'math' })}
            />
          )}

          {route.name === 'profile' && (
            <ProfilePage
              state={state}
              activeProfile={activeProfile}
              speechRate={speechRate}
              onChangeSpeechRate={handleChangeSpeechRate}
              onAddProfile={(input) => setState((prev) => addProfile(prev, input))}
              onSwitchProfile={(id) => {
                setState((prev) => switchProfile(prev, id));
                pushToast('已切换学习档案');
              }}
              onDeleteProfile={(id) => {
                setState((prev) => deleteProfile(prev, id));
                pushToast('档案已更新');
              }}
              onImportState={(merged, message) => {
                setState(merged);
                pushToast(message);
              }}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="bottom-nav" aria-label="移动端导航">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`bottom-nav-item ${isNavActive(item.id) ? 'active' : ''}`}
            onClick={() => navigate(item.target)}
          >
            {item.icon}
            <span>{item.label}</span>
            {item.badge !== undefined && (
              <span className="bottom-badge">{item.badge}</span>
            )}
          </button>
        ))}
      </nav>

      {breakOverlay}
      {toastLayer}
    </div>
  );
}
