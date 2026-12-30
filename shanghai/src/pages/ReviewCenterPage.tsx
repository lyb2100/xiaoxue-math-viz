import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Heart,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type { ChildProfile, Question, Subject } from '../core/types';
import { getGrowthMessage, getMemoryStages } from '../core/companion';
import { DEFAULT_REVIEW_LIMIT, getDueCards, getSRSStats } from '../core/srs';
import { SUBJECT_META, SUBJECT_ORDER, getQuestionLookup } from '../data';
import { AITutorDrawer } from '../components/AITutorDrawer';
import { CardDeck } from '../components/CardDeck';
import {
  ClassifyBinsGame,
  MatchPairsGame,
  OrderSequenceGame,
} from '../components/InteractiveExercises';
import { MascotCompanion, type MascotMood } from '../components/MascotCompanion';
import { EmptyState, SubjectPill, TactileButton } from '../components/SubjectBadge';
import { TTSBar } from '../components/TTSBar';

export interface ReviewCenterPageProps {
  profile: ChildProfile;
  speechRate: number;
  onChangeSpeechRate: (rate: number) => void;
  onReviewAnswer: (params: {
    question: Question;
    subject: Subject;
    lessonId?: string;
    storyId?: string;
    isCorrect: boolean;
    combo: number;
  }) => void;
  onGoCourses: () => void;
}

const STAGE_GRADIENTS: Record<string, { bar: string; badgeBg: string; badgeColor: string }> = {
  day1: {
    bar: 'linear-gradient(180deg, #ff8a65 0%, #e64a19 100%)',
    badgeBg: '#FDEBE8',
    badgeColor: '#B53225',
  },
  day3: {
    bar: 'linear-gradient(180deg, #ffb74d 0%, #f57c00 100%)',
    badgeBg: '#FFF3E2',
    badgeColor: '#C66E08',
  },
  day7: {
    bar: 'linear-gradient(180deg, #64b5f6 0%, #1e88e5 100%)',
    badgeBg: '#E8F3FF',
    badgeColor: '#1563BC',
  },
  day14: {
    bar: 'linear-gradient(180deg, #4db6ac 0%, #20a464 100%)',
    badgeBg: '#E5F7EE',
    badgeColor: '#147A48',
  },
  day30: {
    bar: 'linear-gradient(180deg, #a78bfa 0%, #7c3aed 100%)',
    badgeBg: '#F2EEFF',
    badgeColor: '#5B21B6',
  },
};

export function ReviewCenterPage({
  profile,
  speechRate,
  onChangeSpeechRate,
  onReviewAnswer,
  onGoCourses,
}: ReviewCenterPageProps) {
  const [inSession, setInSession] = useState(false);
  const [sessionIds, setSessionIds] = useState<string[]>([]);
  const [slideIndex, setSlideIndex] = useState(0);
  const [answersMap, setAnswersMap] = useState<Record<string, { value: string; ok: boolean }>>({});
  const [fillMap, setFillMap] = useState<Record<string, string>>({});
  const [combo, setCombo] = useState(0);
  const [aiTarget, setAiTarget] = useState<{ question: Question; subject: Subject; userAnswer: string } | null>(null);

  const stats = useMemo(() => getSRSStats(profile.srsCards), [profile.srsCards]);
  const memoryStages = useMemo(() => getMemoryStages(profile.srsCards), [profile.srsCards]);
  const maxStageCount = useMemo(
    () => Math.max(1, ...memoryStages.map((s) => s.count)),
    [memoryStages],
  );
  const dueCards = useMemo(
    () => getDueCards(profile.srsCards, Date.now(), DEFAULT_REVIEW_LIMIT),
    [profile.srsCards],
  );

  const subjectStats = useMemo(
    () =>
      SUBJECT_ORDER.map((subj) => ({
        subject: subj,
        stats: getSRSStats(profile.srsCards, Date.now(), subj),
      })),
    [profile.srsCards],
  );

  const startSession = () => {
    const playable = dueCards
      .filter((c) => Boolean(getQuestionLookup(c.questionId)))
      .slice(0, DEFAULT_REVIEW_LIMIT)
      .map((c) => c.questionId);
    if (playable.length === 0) return;
    setSessionIds(playable);
    setSlideIndex(0);
    setAnswersMap({});
    setFillMap({});
    setCombo(0);
    setAiTarget(null);
    setInSession(true);
  };

  if (inSession) {
    const answeredTotal = sessionIds.filter((id) => Boolean(answersMap[id])).length;
    const correctCount = sessionIds.filter((id) => answersMap[id]?.ok).length;

    const handleCardSubmit = (qId: string, answerValue: string) => {
      if (answersMap[qId]) return;
      const lookup = getQuestionLookup(qId);
      if (!lookup) return;
      const trimmed = answerValue.trim();
      if (!trimmed) return;
      const ok = trimmed.toLowerCase() === lookup.question.answer.trim().toLowerCase();
      const nextCombo = ok ? combo + 1 : 0;
      setCombo(nextCombo);
      setAnswersMap((prev) => ({ ...prev, [qId]: { value: trimmed, ok } }));
      onReviewAnswer({
        question: lookup.question,
        subject: lookup.subject,
        lessonId: lookup.lessonId,
        storyId: lookup.storyId,
        isCorrect: ok,
        combo: nextCombo,
      });
    };

    const handleInteractiveResult = (qId: string, ok: boolean, label: string) => {
      if (answersMap[qId]) return;
      const lookup = getQuestionLookup(qId);
      if (!lookup) return;
      const nextCombo = ok ? combo + 1 : 0;
      setCombo(nextCombo);
      setAnswersMap((prev) => ({ ...prev, [qId]: { value: label, ok } }));
      onReviewAnswer({
        question: lookup.question,
        subject: lookup.subject,
        lessonId: lookup.lessonId,
        storyId: lookup.storyId,
        isCorrect: ok,
        combo: nextCombo,
      });
    };

    const questionSlides = sessionIds.map((qId, idx) => {
      const lookup = getQuestionLookup(qId);
      if (!lookup) return null;
      const q = lookup.question;
      const opts =
        q.options && q.options.length > 0
          ? q.options
          : q.type === 'true_false'
            ? ['正确', '错误']
            : [];
      const result = answersMap[qId];
      const submitted = Boolean(result);
      const fillVal = fillMap[qId] ?? '';
      const mood: MascotMood = !submitted ? 'thinking' : result.ok ? 'happy' : 'encourage';
      const mascotMsg = !submitted
        ? getGrowthMessage('thinking', { seed: idx })
        : result.ok
          ? getGrowthMessage('happy', { combo })
          : getGrowthMessage('encourage', { wrongCount: idx + 1 });

      return (
        <div
          key={qId}
          className="card"
          style={{
            borderTop: `6px solid ${submitted ? (result.ok ? '#20A464' : '#E24A3B') : 'var(--gem)'}`,
            padding: '24px 26px',
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
              <span className="pill" style={{ background: '#F2EEFF', color: '#5B21B6' }}>
                快闪卡 {idx + 1} / {sessionIds.length}
              </span>
              <SubjectPill subject={lookup.subject} />
              <span className="pill pill-muted">{lookup.sourceTitle}</span>
            </div>
            <MascotCompanion size="sm" mood={mood} message={mascotMsg} />
          </div>

          <div style={{ fontSize: 22, fontWeight: 900, lineHeight: 1.5, color: 'var(--ink)' }}>
            {q.prompt}
          </div>

          {q.speakText && (
            <TTSBar
              text={q.speakText}
              lang={lookup.subject === 'english' ? 'en-US' : 'zh-CN'}
              rate={speechRate}
              onRateChange={onChangeSpeechRate}
              compact
            />
          )}

          {q.type === 'match_pairs' ? (
            <MatchPairsGame
              pairs={q.pairs ?? []}
              disabled={submitted}
              onComplete={(ok) => handleInteractiveResult(qId, ok, ok ? '全部配对成功' : '已重试完成')}
            />
          ) : q.type === 'order_sequence' ? (
            <OrderSequenceGame
              items={q.items ?? []}
              correctOrder={q.correctOrder ?? []}
              disabled={submitted}
              onSubmit={(ok) => handleInteractiveResult(qId, ok, ok ? '排序正确' : '排序有误')}
            />
          ) : q.type === 'classify_bins' ? (
            <ClassifyBinsGame
              bins={q.bins ?? []}
              cardAssignments={q.cardAssignments ?? []}
              disabled={submitted}
              onComplete={(ok) => handleInteractiveResult(qId, ok, ok ? '全部分类正确' : '已重试完成')}
            />
          ) : q.type === 'fill_blank' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <input
                className="text-input"
                style={{ fontSize: 18, padding: '14px 16px', minHeight: 54 }}
                placeholder="输入你的答案…"
                value={submitted ? result.value : fillVal}
                disabled={submitted}
                onChange={(e) => setFillMap((prev) => ({ ...prev, [qId]: e.target.value }))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && fillVal.trim()) {
                    handleCardSubmit(qId, fillVal);
                  }
                }}
              />
              {!submitted && (
                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <TactileButton
                    variant="gem"
                    size="lg"
                    disabled={!fillVal.trim()}
                    onClick={() => handleCardSubmit(qId, fillVal)}
                  >
                    确认答案
                  </TactileButton>
                </div>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {opts.map((opt) => {
                let cls = 'option-btn';
                if (submitted) {
                  if (opt === q.answer) cls += ' correct';
                  else if (opt === result.value) cls += ' wrong';
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    className={cls}
                    style={{ minHeight: 56, padding: '13px 18px', fontSize: 17, fontWeight: 800, textAlign: 'left' }}
                    disabled={submitted}
                    onClick={() => handleCardSubmit(qId, opt)}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          )}

          {submitted && (
            <>
              <div className={`feedback-box ${result.ok ? 'ok' : 'err'}`} style={{ padding: '14px 16px' }}>
                <div style={{ fontWeight: 900, fontSize: 16, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  {result.ok ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                  {result.ok
                    ? '记得真牢！记忆树长大一格！'
                    : q.type === 'match_pairs' || q.type === 'order_sequence' || q.type === 'classify_bins'
                      ? '再看一眼解析，下次一定一次通关！'
                      : `正确答案：${q.answer}`}
                </div>
                <div style={{ fontSize: 14.5, lineHeight: 1.6 }}>{q.explanation}</div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                <button
                  type="button"
                  className="btn-3d btn-ghost btn-3d-sm"
                  onClick={() =>
                    setAiTarget({
                      question: q,
                      subject: lookup.subject,
                      userAnswer: result.value,
                    })
                  }
                >
                  <Sparkles size={14} color="#573AC4" />
                  AI 助教讲解
                </button>
                <TactileButton
                  variant="primary"
                  size="sm"
                  onClick={() => setSlideIndex((i) => i + 1)}
                >
                  {idx < sessionIds.length - 1 ? '下一张卡' : '查看本轮结算'}
                  <ArrowRight size={15} />
                </TactileButton>
              </div>
            </>
          )}
        </div>
      );
    }).filter(Boolean) as React.ReactNode[];

    const summarySlide = (
      <div
        key="review-summary"
        className="card"
        style={{
          textAlign: 'center',
          padding: '34px 24px',
          background: 'linear-gradient(180deg, #F6F2FF 0%, #E8F8F0 100%)',
          border: '3px solid #C4B5FD',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 14,
        }}
      >
        <MascotCompanion
          size="md"
          mood={answeredTotal === sessionIds.length ? 'happy' : 'encourage'}
          message={
            answeredTotal === sessionIds.length
              ? getGrowthMessage('happy', { combo: correctCount })
              : '还有卡片没翻完哦，往前再看看吧！'
          }
        />
        <h2 style={{ margin: 0, fontSize: 25, fontWeight: 900 }}>
          {answeredTotal === sessionIds.length ? '本轮快闪复习完成！' : '就差最后几张啦'}
        </h2>
        <p className="muted" style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>
          已答 {answeredTotal} / {sessionIds.length} 题 · 答对 {correctCount} 题 · 全程不扣爱心 💚
        </p>
        <div style={{ marginTop: 6 }}>
          <TactileButton variant="primary" size="lg" onClick={() => setInSession(false)}>
            返回记忆树
          </TactileButton>
        </div>
      </div>
    );

    const slides = [...questionSlides, summarySlide];
    const labels = [...sessionIds.map((_, i) => `卡片 ${i + 1}`), '结算'];

    return (
      <div
        className="ipad-stage"
        style={{
          display: 'flex',
          flexDirection: 'column',
          height: 'calc(100dvh - 108px)',
          minHeight: 540,
          gap: 8,
        }}
      >
        <div
          style={{
            flexShrink: 0,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 8,
          }}
        >
          <button
            type="button"
            className="btn-3d btn-ghost btn-3d-sm"
            onClick={() => setInSession(false)}
          >
            退出快闪复习
          </button>
          <div className="pill" style={{ background: '#E5F7EE', color: '#147A48', fontWeight: 800 }}>
            <Heart size={14} fill="#20A464" color="#20A464" /> 复习模式不扣爱心
          </div>
        </div>

        <div style={{ flex: 1, minHeight: 0 }}>
          <CardDeck
            slides={slides}
            index={slideIndex}
            onChange={setSlideIndex}
            labels={labels}
          />
        </div>

        {aiTarget && (
          <AITutorDrawer
            open={Boolean(aiTarget)}
            onClose={() => setAiTarget(null)}
            subject={aiTarget.subject}
            question={aiTarget.question}
            userAnswer={aiTarget.userAnswer}
            grade={profile.grade}
          />
        )}
      </div>
    );
  }

  return (
    <div>
      <div
        className="page-header"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <h1 className="page-title">复习中心</h1>
          <p className="page-subtitle">
            艾宾浩斯 5 级记忆树 · 每轮最多 5 张快闪卡 · 不扣爱心
          </p>
        </div>
        {dueCards.length > 0 && (
          <TactileButton variant="danger" size="lg" onClick={startSession}>
            <RotateCcw size={17} />
            开始快闪复习（{Math.min(dueCards.length, DEFAULT_REVIEW_LIMIT)} 题）
          </TactileButton>
        )}
      </div>

      {/* Ebbinghaus 5-Stage Memory Tree + Mascot Encouragement */}
      <section className="card" style={{ marginBottom: 18 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 12,
            marginBottom: 8,
          }}
        >
          <div>
            <h2 className="section-title" style={{ marginBottom: 4 }}>
              🌳 艾宾浩斯 5 级记忆树
            </h2>
            <div className="muted" style={{ fontSize: 13, fontWeight: 700 }}>
              答对一次就往右长高一格，稳稳记住不遗忘
            </div>
          </div>
          <MascotCompanion
            size="sm"
            mood={stats.due === 0 ? 'happy' : 'encourage'}
            message={
              stats.due === 0
                ? '记忆树绿意盎然，今天没有到期错题！'
                : `有 ${stats.due} 张卡片等着浇水，答错也是成长！`
            }
          />
        </div>

        <div className="memory-tree-bars" role="img" aria-label="艾宾浩斯 5 级记忆柱状图">
          {memoryStages.map((stage) => {
            const theme = STAGE_GRADIENTS[stage.key] ?? STAGE_GRADIENTS.day14;
            const heightPct =
              stage.count > 0 ? Math.max(14, Math.round((stage.count / maxStageCount) * 100)) : 6;
            return (
              <div key={stage.key} className="memory-tree-col">
                <div
                  className="memory-tree-count"
                  style={{ color: stage.count > 0 ? theme.badgeColor : 'var(--ink-soft)' }}
                >
                  {stage.count}
                </div>
                <div className="memory-tree-track">
                  <div
                    className="memory-tree-fill"
                    style={{
                      height: `${heightPct}%`,
                      background: stage.count > 0 ? theme.bar : '#E4DCCD',
                    }}
                  />
                </div>
                <div
                  className="memory-tree-label"
                  style={{
                    padding: '2px 8px',
                    borderRadius: 999,
                    background: theme.badgeBg,
                    color: theme.badgeColor,
                  }}
                >
                  {stage.label}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Overview Stats */}
      <div className="grid-4" style={{ marginBottom: 18 }}>
        <div className="card card-compact" style={{ background: '#FDEBE8', borderColor: '#F4B6AC' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#B53225' }}>待复习错题</div>
          <div style={{ fontSize: 26, fontWeight: 900, color: '#B53225' }}>{stats.due}</div>
        </div>
        <div className="card card-compact" style={{ background: '#FFF3E2', borderColor: '#F5CB90' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#C66E08' }}>巩固中</div>
          <div style={{ fontSize: 26, fontWeight: 900, color: '#C66E08' }}>{stats.learning}</div>
        </div>
        <div className="card card-compact" style={{ background: '#E5F7EE', borderColor: '#9CDCB9' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#147A48' }}>已掌握</div>
          <div style={{ fontSize: 26, fontWeight: 900, color: '#147A48' }}>{stats.mastered}</div>
        </div>
        <div className="card card-compact">
          <div className="muted" style={{ fontSize: 12, fontWeight: 700 }}>累计收录</div>
          <div style={{ fontSize: 26, fontWeight: 900 }}>{stats.total}</div>
        </div>
      </div>

      {/* Weak Subjects Breakdown */}
      <section className="card" style={{ marginBottom: 18 }}>
        <h2 className="section-title">📊 薄弱学科分布</h2>
        <div className="grid-2">
          {subjectStats.map(({ subject, stats: s }) => {
            const meta = SUBJECT_META[subject];
            const ratio = stats.total > 0 ? Math.round((s.learning / stats.total) * 100) : 0;
            return (
              <div key={subject} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5, fontWeight: 800 }}>
                  <span style={{ color: meta.colorDark }}>
                    {meta.emoji} {meta.name}
                  </span>
                  <span className="muted">
                    待复习 {s.due} · 已掌握 {s.mastered}
                  </span>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{ width: `${ratio}%`, background: meta.color }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Due Queue Preview */}
      {dueCards.length === 0 ? (
        <EmptyState
          emoji="🎉"
          title="太棒了，当前没有到期错题！"
          description="去课程地图挑战新的微课练习吧，答错的题目会自动收录到这里等待间隔复习。"
          action={
            <TactileButton variant="primary" onClick={onGoCourses}>
              去课程地图学习
            </TactileButton>
          }
        />
      ) : (
        <section className="card">
          <h2 className="section-title">本轮待翻卡片（最多 {DEFAULT_REVIEW_LIMIT} 题）</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {dueCards.map((card) => {
              const lookup = getQuestionLookup(card.questionId);
              return (
                <div
                  key={card.questionId}
                  className="card-compact"
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                    background: 'var(--surface-warm)',
                    border: '2px solid var(--border)',
                    flexWrap: 'wrap',
                  }}
                >
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                      <SubjectPill subject={card.subject} />
                      <span className="pill pill-muted">错 {card.wrongCount} 次</span>
                    </div>
                    <div style={{ fontWeight: 700, fontSize: 14.5 }}>
                      {lookup?.question.prompt ?? card.prompt ?? card.questionId}
                    </div>
                  </div>
                  <span className="pill" style={{ background: '#FDEBE8', color: '#B53225' }}>
                    已到期
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
