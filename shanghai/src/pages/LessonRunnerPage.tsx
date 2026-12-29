import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Flame,
  FlaskConical,
  Gem,
  Lightbulb,
  MessageCircleHeart,
  RotateCcw,
  Sparkles,
  Volume2,
  XCircle,
} from 'lucide-react';
import type { EconomyReward, MascotMood, Question, Subject } from '../core/types';
import { calculateLessonReward } from '../core/economy';
import { getGrowthMessage, shouldSuggestBreak } from '../core/companion';
import { SUBJECT_META, getLessonById, getNextLessonInSubject } from '../data';
import { speak, stopTTS, type TTSLang } from '../lib/tts';
import { AITutorDrawer } from '../components/AITutorDrawer';
import { CardDeck } from '../components/CardDeck';
import { ConceptVisual } from '../components/ConceptVisual';
import {
  ClassifyBinsGame,
  MatchPairsGame,
  OrderSequenceGame,
} from '../components/InteractiveExercises';
import { MascotCompanion } from '../components/MascotCompanion';
import { EmptyState, SubjectPill, TactileButton } from '../components/SubjectBadge';
import { TTSBar } from '../components/TTSBar';
import { VizDrawer } from '../components/VizDrawer';

export interface LessonRunnerPageProps {
  lessonId: string;
  speechRate: number;
  streak: number;
  sessionSeconds?: number;
  onChangeSpeechRate: (rate: number) => void;
  onBack: (subject?: Subject) => void;
  onOpenLesson: (lessonId: string) => void;
  onRecordAnswer: (params: {
    question: Question;
    subject: Subject;
    lessonId: string;
    isCorrect: boolean;
    combo: number;
  }) => EconomyReward;
  onCompleteLesson: (params: {
    lessonId: string;
    subject: Subject;
    reward: EconomyReward;
  }) => void;
  onMarkPreviewed?: (lessonId: string) => void;
  onMarkReviewed?: (lessonId: string) => void;
  onAddStudyMinutes?: (mins: number) => void;
  onAnswerMomentChange?: (busy: boolean) => void;
  onTrackSpeaking: (subject: Subject) => void;
  onTrackMathViz: () => void;
}

type Stage = 'preview' | 'learn' | 'review';

function normalizeAnswer(val: string): string {
  return val.trim().toLowerCase().replace(/\s+/g, ' ');
}

function getQuestionTypeLabel(type: Question['type']): string {
  switch (type) {
    case 'single_choice':
      return '单选题';
    case 'true_false':
      return '判断题';
    case 'fill_blank':
      return '填空题';
    case 'listen_choice':
      return '听音选答';
    case 'match_pairs':
      return '连线配对';
    case 'order_sequence':
      return '顺序排列';
    case 'classify_bins':
      return '分类投放';
  }
}

export function LessonRunnerPage({
  lessonId,
  speechRate,
  streak,
  sessionSeconds = 0,
  onChangeSpeechRate,
  onBack,
  onOpenLesson,
  onRecordAnswer,
  onCompleteLesson,
  onMarkPreviewed,
  onMarkReviewed,
  onAnswerMomentChange,
  onTrackSpeaking,
  onTrackMathViz,
}: LessonRunnerPageProps) {
  const lesson = getLessonById(lessonId);

  const [stage, setStage] = useState<Stage>('preview');
  const [deckIndex, setDeckIndex] = useState(0);
  const [reviewDeckIndex, setReviewDeckIndex] = useState(0);

  // Stage 1: Preview
  const [previewChoice, setPreviewChoice] = useState<string | null>(null);
  const [showPreviewHint, setShowPreviewHint] = useState(false);

  // Stage 2: Learn & Reading
  const [activeSentenceKey, setActiveSentenceKey] = useState<string | null>(null);
  const [showTranslation, setShowTranslation] = useState(true);

  // Stage 2: Quiz state
  const [queue, setQueue] = useState<string[]>([]);
  const [masteredIds, setMasteredIds] = useState<string[]>([]);
  const [firstTryWrongIds, setFirstTryWrongIds] = useState<string[]>([]);
  const [retryCounter, setRetryCounter] = useState(0);
  const [selectedOption, setSelectedOption] = useState('');
  const [fillInput, setFillInput] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [lastCorrect, setLastCorrect] = useState(false);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [sessionXp, setSessionXp] = useState(0);
  const [sessionGems, setSessionGems] = useState(0);
  const [quizFinished, setQuizFinished] = useState(false);
  const [completedReward, setCompletedReward] = useState<EconomyReward | null>(null);

  // Stage 3: Flashcards
  const [flippedMap, setFlippedMap] = useState<Record<number, boolean>>({});
  const [rememberedMap, setRememberedMap] = useState<Record<number, 'known' | 'again'>>({});

  // Drawers
  const [aiOpen, setAiOpen] = useState(false);
  const [vizOpen, setVizOpen] = useState(false);
  const [activeVizIdx, setActiveVizIdx] = useState(0);

  const previewMarkedRef = useRef<string | null>(null);
  const reviewMarkedRef = useRef<string | null>(null);
  const answerTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!lesson) return;
    stopTTS();
    setStage('preview');
    setDeckIndex(0);
    setReviewDeckIndex(0);
    setPreviewChoice(null);
    setShowPreviewHint(false);
    setActiveSentenceKey(null);
    setQueue(lesson.questions.map((q) => q.id));
    setMasteredIds([]);
    setFirstTryWrongIds([]);
    setRetryCounter(0);
    setSelectedOption('');
    setFillInput('');
    setSubmitted(false);
    setLastCorrect(false);
    setCombo(0);
    setBestCombo(0);
    setSessionXp(0);
    setSessionGems(0);
    setQuizFinished(false);
    setCompletedReward(null);
    setFlippedMap({});
    setRememberedMap({});
    setAiOpen(false);
    setVizOpen(false);
    setActiveVizIdx(0);
    previewMarkedRef.current = null;
    reviewMarkedRef.current = null;
  }, [lessonId, lesson]);

  useEffect(() => {
    return () => {
      stopTTS();
      if (answerTimerRef.current !== null) {
        window.clearTimeout(answerTimerRef.current);
      }
      onAnswerMomentChange?.(false);
    };
  }, [onAnswerMomentChange]);

  // 自动记录预习完成
  useEffect(() => {
    if (!lesson) return;
    if (previewChoice !== null && previewMarkedRef.current !== lesson.id) {
      previewMarkedRef.current = lesson.id;
      onMarkPreviewed?.(lesson.id);
    }
  }, [previewChoice, lesson, onMarkPreviewed]);

  // 自动记录复习完成
  useEffect(() => {
    if (!lesson) return;
    if (stage === 'review' && reviewMarkedRef.current !== lesson.id) {
      reviewMarkedRef.current = lesson.id;
      onMarkReviewed?.(lesson.id);
    }
  }, [stage, lesson, onMarkReviewed]);

  const questionMap = useMemo(() => {
    const map = new Map<string, Question>();
    lesson?.questions.forEach((q) => map.set(q.id, q));
    return map;
  }, [lesson]);

  if (!lesson) {
    return (
      <div className="ipad-stage" style={{ justifyContent: 'center', padding: 20 }}>
        <EmptyState
          emoji="📭"
          title="未找到这节微课"
          description="课程可能已移动或编号有误，请返回课程地图重新选择。"
          action={
            <TactileButton variant="primary" onClick={() => onBack()}>
              返回课程地图
            </TactileButton>
          }
        />
      </div>
    );
  }

  const meta = SUBJECT_META[lesson.subject];
  const defaultLang: TTSLang = lesson.subject === 'english' ? 'en-US' : 'zh-CN';
  const totalQuestions = lesson.questions.length;
  const currentQId = queue[0];
  const currentQuestion = currentQId ? questionMap.get(currentQId) : undefined;
  const nextLesson = getNextLessonInSubject(lesson.id);
  const vizLinks = lesson.vizLinks ?? [];
  const hasViz = vizLinks.length > 0;
  const activeViz = vizLinks[Math.min(activeVizIdx, Math.max(0, vizLinks.length - 1))];

  const previewData = lesson.preview ?? {
    question: `猜一猜，今天要学的「${lesson.title}」最有趣的地方是什么？`,
    visualKey: lesson.visualKey,
    emoji: meta.emoji,
    options: ['和生活里的东西有关', '有很多巧办法', '能自己动手试一试'],
    hint: lesson.summary,
    answerReveal: lesson.summary,
  };

  const flashcards =
    lesson.flashcards && lesson.flashcards.length > 0
      ? lesson.flashcards
      : lesson.knowledgePoints.slice(0, 3).map((kp) => ({
          front: kp.title,
          back: kp.content.slice(0, 60),
          emoji: meta.emoji,
        }));

  // 触发答题瞬间保护，避免护眼弹窗在提交答案的一刹那弹出
  const pulseAnswerMoment = () => {
    onAnswerMomentChange?.(true);
    if (answerTimerRef.current !== null) {
      window.clearTimeout(answerTimerRef.current);
    }
    answerTimerRef.current = window.setTimeout(() => {
      onAnswerMomentChange?.(false);
    }, 2500);
  };

  const handlePlaySentence = (key: string, text: string, lang?: string) => {
    setActiveSentenceKey(key);
    const resolvedLang: TTSLang =
      lang === 'en-US' || lang === 'en-GB' ? lang : defaultLang;
    const res = speak(text, {
      lang: resolvedLang,
      rate: speechRate,
      onEnd: () => setActiveSentenceKey(null),
      onError: () => setActiveSentenceKey(null),
    });
    if (res.ok) {
      onTrackSpeaking(lesson.subject);
    }
  };

  const recordQuizResult = (q: Question, isCorrect: boolean) => {
    if (submitted) return;
    pulseAnswerMoment();
    const nextCombo = isCorrect ? combo + 1 : 0;
    const reward = onRecordAnswer({
      question: q,
      subject: lesson.subject,
      lessonId: lesson.id,
      isCorrect,
      combo: nextCombo,
    });

    setCombo(nextCombo);
    if (nextCombo > bestCombo) setBestCombo(nextCombo);
    setSessionXp((v) => v + reward.xp);
    setSessionGems((v) => v + reward.gems);
    setLastCorrect(isCorrect);
    setSubmitted(true);

    if (!isCorrect && !firstTryWrongIds.includes(q.id)) {
      setFirstTryWrongIds((prev) => [...prev, q.id]);
    }
  };

  const handleSubmitStandard = () => {
    if (!currentQuestion || submitted) return;
    const userVal =
      currentQuestion.type === 'fill_blank' ? fillInput.trim() : selectedOption;
    if (!userVal) return;
    const isCorrect =
      normalizeAnswer(userVal) === normalizeAnswer(currentQuestion.answer);
    recordQuizResult(currentQuestion, isCorrect);
  };

  const handleNextQuestion = () => {
    if (!currentQuestion) return;
    if (lastCorrect) {
      const nextMastered = masteredIds.includes(currentQuestion.id)
        ? masteredIds
        : [...masteredIds, currentQuestion.id];
      const remaining = queue.slice(1);
      setMasteredIds(nextMastered);
      setQueue(remaining);

      if (remaining.length === 0) {
        const correctFirstTry = totalQuestions - firstTryWrongIds.length;
        const finalReward = calculateLessonReward({
          correctCount: Math.max(0, correctFirstTry),
          totalCount: totalQuestions,
          streak,
        });
        setCompletedReward(finalReward);
        setQuizFinished(true);
        onCompleteLesson({
          lessonId: lesson.id,
          subject: lesson.subject,
          reward: finalReward,
        });
        setStage('review');
        setReviewDeckIndex(0);
      }
    } else {
      // 温和回炉：排到队尾，稍后再试一次
      setQueue((prev) => [...prev.slice(1), currentQuestion.id]);
    }

    setRetryCounter((c) => c + 1);
    setSelectedOption('');
    setFillInput('');
    setSubmitted(false);
    setLastCorrect(false);
  };

  const optionList = (q: Question): string[] => {
    if (q.options && q.options.length > 0) return q.options;
    if (q.type === 'true_false') return ['正确', '错误'];
    return [];
  };

  const openViz = (idx = 0) => {
    setActiveVizIdx(idx);
    setVizOpen(true);
    onTrackMathViz();
  };

  // ==================== Build Stage 2 CardDeck Slides ====================
  const stage2Slides: React.ReactNode[] = [];
  const stage2Labels: string[] = [];

  // 1. 每个 knowledgePoint 独占 1 页
  lesson.knowledgePoints.forEach((kp, idx) => {
    stage2Labels.push(`要点${idx + 1}`);
    stage2Slides.push(
      <div className="split-ipad" key={`kp-${idx}`}>
        <ConceptVisual
          visualKey={lesson.visualKey}
          subject={lesson.subject}
        />
        <div
          className="card"
          style={{
            padding: '22px 24px',
            borderRadius: 24,
            borderTop: `5px solid ${meta.color}`,
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <span className="pill" style={{ background: meta.colorSoft, color: meta.colorDark, fontSize: 13 }}>
              <BookOpen size={14} />
              要点 {idx + 1} / {lesson.knowledgePoints.length}
            </span>
            <button
              type="button"
              className="btn-3d btn-ghost btn-3d-sm"
              onClick={() => {
                const res = speak(`${kp.title}。${kp.content}`, {
                  lang: defaultLang === 'en-US' ? 'zh-CN' : defaultLang,
                  rate: speechRate,
                });
                if (res.ok) onTrackSpeaking(lesson.subject);
              }}
            >
              <Volume2 size={15} />
              朗读
            </button>
          </div>

          <h2 style={{ margin: 0, fontSize: 26, fontWeight: 900, color: 'var(--ink)', lineHeight: 1.3 }}>
            {kp.title}
          </h2>

          <p style={{ margin: 0, fontSize: 18, lineHeight: 1.75, whiteSpace: 'pre-line', color: 'var(--ink)' }}>
            {kp.content}
          </p>

          {kp.tip && (
            <div className="tip-box" style={{ fontSize: 15, lineHeight: 1.55 }}>
              <div style={{ fontWeight: 900, marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                {lesson.subject === 'science' ? <FlaskConical size={16} /> : <Lightbulb size={16} />}
                {lesson.subject === 'science' ? '小实验提示' : '记忆小口诀'}
              </div>
              {kp.tip}
            </div>
          )}
        </div>
      </div>,
    );
  });

  // 2. 跟读句子（若含 passages）每句独占 1 页
  if (lesson.passages && lesson.passages.length > 0) {
    lesson.passages.forEach((passage, pIdx) => {
      if (passage.sentences && passage.sentences.length > 0) {
        passage.sentences.forEach((sentence, sIdx) => {
          const key = `${pIdx}-${sIdx}`;
          const isActive = activeSentenceKey === key;
          stage2Labels.push(`跟读${sIdx + 1}`);
          stage2Slides.push(
            <div
              key={`sent-${key}`}
              className="card"
              style={{
                maxWidth: 760,
                width: '100%',
                margin: '0 auto',
                padding: '28px 26px',
                borderRadius: 28,
                border: `3px solid ${isActive ? '#f5931e' : 'var(--border-strong)'}`,
                background: isActive ? '#fff8ec' : '#ffffff',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                gap: 18,
              }}
            >
              <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <span className="pill" style={{ background: '#fff3e2', color: '#c66e08', fontSize: 13 }}>
                  🎧 {passage.title || '听读跟读'} · 第 {sIdx + 1} 句
                </span>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <button
                    type="button"
                    className={`btn-3d btn-3d-sm ${Math.abs(speechRate - 0.7) < 0.05 ? 'btn-warning' : 'btn-ghost'}`}
                    onClick={() => onChangeSpeechRate(0.7)}
                  >
                    0.7x 慢速
                  </button>
                  <button
                    type="button"
                    className={`btn-3d btn-3d-sm ${Math.abs(speechRate - 1.0) < 0.05 ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => onChangeSpeechRate(1.0)}
                  >
                    1.0x 正常
                  </button>
                  {lesson.subject === 'english' && (
                    <button
                      type="button"
                      className="btn-3d btn-ghost btn-3d-sm"
                      onClick={() => setShowTranslation((v) => !v)}
                    >
                      {showTranslation ? '隐译' : '显译'}
                    </button>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => handlePlaySentence(key, sentence.text, passage.lang)}
                style={{
                  width: '100%',
                  padding: '26px 20px',
                  borderRadius: 22,
                  border: `2.5px dashed ${isActive ? '#f5931e' : '#d8ccb4'}`,
                  background: isActive ? '#fff2d6' : 'var(--surface-warm)',
                  cursor: 'pointer',
                  fontSize: 28,
                  fontWeight: 900,
                  lineHeight: 1.45,
                  color: 'var(--ink)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <span>{sentence.text}</span>
                <span
                  className="pill"
                  style={{
                    background: isActive ? '#f5931e' : '#ffffff',
                    color: isActive ? '#ffffff' : '#c66e08',
                    fontSize: 13,
                  }}
                >
                  <Volume2 size={15} />
                  {isActive ? '正在朗读…' : '点我大声朗读'}
                </span>
              </button>

              {showTranslation && sentence.translation && (
                <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--ink-muted)' }}>
                  {sentence.translation}
                </div>
              )}

              {sentence.note && (
                <div
                  style={{
                    fontSize: 14,
                    fontWeight: 700,
                    color: '#9e6d04',
                    background: '#fff9e6',
                    border: '1.5px solid #f4d375',
                    padding: '8px 14px',
                    borderRadius: 12,
                  }}
                >
                  💡 {sentence.note}
                </div>
              )}
            </div>,
          );
        });
      } else if (passage.text) {
        stage2Labels.push(`朗读${pIdx + 1}`);
        stage2Slides.push(
          <div
            key={`passage-${pIdx}`}
            className="card"
            style={{
              maxWidth: 760,
              width: '100%',
              margin: '0 auto',
              padding: '26px 24px',
              borderRadius: 24,
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <span className="pill" style={{ background: '#fff3e2', color: '#c66e08' }}>
                {passage.title || '课文朗读'}
              </span>
              <TTSBar
                text={passage.text}
                lang={defaultLang}
                rate={speechRate}
                onRateChange={onChangeSpeechRate}
                onPlay={() => onTrackSpeaking(lesson.subject)}
                label="点我朗读"
                compact
              />
            </div>
            <p style={{ margin: 0, fontSize: 20, fontWeight: 700, lineHeight: 1.8 }}>
              {passage.text}
            </p>
          </div>,
        );
      }
    });
  }

  // 3. 闯关练习一题一屏（位于学练翻页末尾）
  const quizSlideIdx = stage2Slides.length;
  const quizMood: MascotMood = submitted
    ? lastCorrect
      ? 'happy'
      : 'encourage'
    : currentQuestion && firstTryWrongIds.includes(currentQuestion.id)
      ? 'thinking'
      : 'idle';
  const quizMascotMsg = submitted
    ? getGrowthMessage(lastCorrect ? 'happy' : 'encourage', {
        combo,
        wrongCount: firstTryWrongIds.length,
        seed: retryCounter + masteredIds.length,
      })
    : getGrowthMessage(quizMood, {
        subject: lesson.subject,
        seed: masteredIds.length + retryCounter,
      });

  stage2Labels.push(quizFinished ? '闯关完成' : `闯关 ${masteredIds.length}/${totalQuestions}`);
  stage2Slides.push(
    <div key="quiz-stage" style={{ width: '100%', maxWidth: 860, margin: '0 auto' }}>
      {quizFinished ? (
        <div className="card" style={{ textAlign: 'center', padding: '28px 22px', borderRadius: 26 }}>
          <MascotCompanion
            mood="happy"
            size="md"
            message="全部闯关成功！去翻翻闪卡巩固一下吧～"
          />
          <div style={{ marginTop: 18 }}>
            <TactileButton
              variant="success"
              size="lg"
              className="btn-touch-lg"
              onClick={() => {
                setStage('review');
                setReviewDeckIndex(0);
              }}
            >
              进入第 3 步：复习闪卡
              <ArrowRight size={18} />
            </TactileButton>
          </div>
        </div>
      ) : currentQuestion ? (
        <div
          className="card"
          style={{
            padding: '18px 22px',
            borderRadius: 26,
            borderTop: `5px solid ${meta.color}`,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          {/* Compact quiz top bar */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className="pill" style={{ background: meta.colorSoft, color: meta.colorDark }}>
                {getQuestionTypeLabel(currentQuestion.type)}
              </span>
              <span className="pill pill-muted">
                已掌握 {masteredIds.length}/{totalQuestions}
              </span>
              {combo >= 2 && (
                <span className="pill" style={{ background: '#fff0e6', color: '#c94718' }}>
                  <Flame size={13} /> 连对 {combo}
                </span>
              )}
              {firstTryWrongIds.includes(currentQuestion.id) && (
                <span className="pill" style={{ background: '#fff3e2', color: '#c66e08' }}>
                  回炉重练
                </span>
              )}
            </div>

            <button
              type="button"
              className="btn-3d btn-gem btn-3d-sm"
              onClick={() => setAiOpen(true)}
            >
              <Sparkles size={14} />
              AI 助教追问
            </button>
          </div>

          {/* Progress bar */}
          <div className="progress-track" style={{ height: 8 }}>
            <div
              className="progress-fill"
              style={{
                width: `${totalQuestions > 0 ? Math.round((masteredIds.length / totalQuestions) * 100) : 100}%`,
                background: 'var(--sci)',
              }}
            />
          </div>

          {/* Mascot live reaction + Prompt */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
            <div style={{ flex: '1 1 280px', fontSize: 21, fontWeight: 900, lineHeight: 1.45, color: 'var(--ink)' }}>
              {currentQuestion.prompt}
            </div>
            <MascotCompanion mood={quizMood} size="sm" message={quizMascotMsg} />
          </div>

          {/* Optional Listen Bar */}
          {(currentQuestion.speakText || currentQuestion.type === 'listen_choice') && (
            <div>
              <TTSBar
                text={currentQuestion.speakText ?? currentQuestion.prompt}
                lang={
                  currentQuestion.type === 'listen_choice' || lesson.subject === 'english'
                    ? 'en-US'
                    : 'zh-CN'
                }
                rate={speechRate}
                onRateChange={onChangeSpeechRate}
                onPlay={() => onTrackSpeaking(lesson.subject)}
                label={currentQuestion.type === 'listen_choice' ? '播放听力题' : '朗读题目'}
                compact
              />
            </div>
          )}

          {/* Question Body (7 types) */}
          {currentQuestion.type === 'match_pairs' ? (
            <MatchPairsGame
              key={`${currentQuestion.id}-${retryCounter}`}
              pairs={currentQuestion.pairs ?? []}
              disabled={submitted}
              onComplete={() => recordQuizResult(currentQuestion, true)}
            />
          ) : currentQuestion.type === 'order_sequence' ? (
            <OrderSequenceGame
              key={`${currentQuestion.id}-${retryCounter}`}
              items={currentQuestion.items ?? []}
              correctOrder={currentQuestion.correctOrder ?? []}
              disabled={submitted}
              onSubmit={(isCorrect) => recordQuizResult(currentQuestion, isCorrect)}
            />
          ) : currentQuestion.type === 'classify_bins' ? (
            <ClassifyBinsGame
              key={`${currentQuestion.id}-${retryCounter}`}
              bins={currentQuestion.bins ?? []}
              cardAssignments={currentQuestion.cardAssignments ?? []}
              disabled={submitted}
              onComplete={() => recordQuizResult(currentQuestion, true)}
            />
          ) : currentQuestion.type === 'fill_blank' ? (
            <div>
              <input
                className="text-input"
                style={{ fontSize: 18, padding: '14px 16px' }}
                placeholder="在这里输入你的答案…"
                value={fillInput}
                disabled={submitted}
                onChange={(e) => setFillInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !submitted) handleSubmitStandard();
                }}
              />
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {optionList(currentQuestion).map((opt, idx) => {
                const isSelected = selectedOption === opt;
                const isCorrectOpt = opt === currentQuestion.answer;
                let cls = 'option-btn';
                if (submitted) {
                  if (isCorrectOpt) cls += ' correct';
                  else if (isSelected) cls += ' wrong';
                } else if (isSelected) {
                  cls += ' selected';
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    className={cls}
                    style={{ minHeight: 54, fontSize: 17 }}
                    disabled={submitted}
                    onClick={() => setSelectedOption(opt)}
                  >
                    <span className="option-key">{String.fromCharCode(65 + idx)}</span>
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Submit button for standard types */}
          {!submitted &&
            currentQuestion.type !== 'match_pairs' &&
            currentQuestion.type !== 'order_sequence' &&
            currentQuestion.type !== 'classify_bins' && (
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <TactileButton
                  variant="primary"
                  size="lg"
                  className="btn-touch-lg"
                  disabled={
                    currentQuestion.type === 'fill_blank'
                      ? !fillInput.trim()
                      : !selectedOption
                  }
                  onClick={handleSubmitStandard}
                >
                  提交答案
                </TactileButton>
              </div>
            )}

          {/* Feedback + Next */}
          {submitted && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className={`feedback-box ${lastCorrect ? 'ok' : 'err'}`}>
                <div style={{ fontWeight: 900, fontSize: 16, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  {lastCorrect ? (
                    <>
                      <CheckCircle2 size={18} /> 回答正确！
                    </>
                  ) : (
                    <>
                      <XCircle size={18} /> 没关系，正确答案是「{currentQuestion.answer}」
                    </>
                  )}
                </div>
                <div style={{ fontSize: 14.5, lineHeight: 1.55 }}>
                  {currentQuestion.explanation}
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <button
                  type="button"
                  className="btn-3d btn-ghost btn-3d-sm"
                  onClick={() => setAiOpen(true)}
                >
                  <Sparkles size={14} color="#573AC4" />
                  举一反三问 AI
                </button>
                <TactileButton
                  variant={lastCorrect ? 'success' : 'warning'}
                  size="lg"
                  className="btn-touch-lg"
                  onClick={handleNextQuestion}
                >
                  {lastCorrect
                    ? queue.length <= 1
                      ? '完成学练 → 去复习闪卡'
                      : '下一题'
                    : '稍后回炉再试'}
                  <ArrowRight size={17} />
                </TactileButton>
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>,
  );

  // ==================== Build Stage 3 Review Slides ====================
  const knownCount = Object.values(rememberedMap).filter((v) => v === 'known').length;
  const breakHint = shouldSuggestBreak(sessionSeconds, 0, 900);

  const stage3Slides: React.ReactNode[] = [];
  const stage3Labels: string[] = [];

  // 3D 翻面闪卡页
  stage3Labels.push(`闪卡 ${knownCount}/${flashcards.length}`);
  stage3Slides.push(
    <div
      key="flashcards-slide"
      style={{
        width: '100%',
        maxWidth: 780,
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <span className="pill" style={{ background: meta.colorSoft, color: meta.colorDark, fontSize: 13 }}>
          ✨ 点卡片翻面自检（记住啦 {knownCount}/{flashcards.length}）
        </span>
        <span className="muted" style={{ fontSize: 13, fontWeight: 700 }}>
          翻过面再点「记住啦」或「再看看」
        </span>
      </div>

      <div
        className="grid-2"
        style={{
          gridTemplateColumns: `repeat(${Math.max(1, Math.min(flashcards.length, 3))}, minmax(0, 1fr))`,
          gap: 14,
        }}
      >
        {flashcards.map((fc, idx) => {
          const isFlipped = Boolean(flippedMap[idx]);
          const mark = rememberedMap[idx];
          return (
            <div key={idx} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div
                className={`flashcard-stage ${isFlipped ? 'is-flipped' : ''}`}
                role="button"
                tabIndex={0}
                aria-label={`闪卡 ${idx + 1}，点击翻面`}
                onClick={() =>
                  setFlippedMap((prev) => ({ ...prev, [idx]: !prev[idx] }))
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setFlippedMap((prev) => ({ ...prev, [idx]: !prev[idx] }));
                  }
                }}
              >
                <div className="flashcard-inner">
                  <div className="flashcard-face">
                    {fc.emoji && <span style={{ fontSize: 34 }}>{fc.emoji}</span>}
                    <div style={{ fontSize: 19, fontWeight: 900, color: 'var(--ink)' }}>
                      {fc.front}
                    </div>
                    <span className="pill pill-muted" style={{ fontSize: 11.5 }}>
                      轻点翻面看答案
                    </span>
                  </div>
                  <div className="flashcard-face flashcard-back">
                    <div style={{ fontSize: 16, fontWeight: 800, color: '#1563bc', lineHeight: 1.5 }}>
                      {fc.back}
                    </div>
                    <span className="pill" style={{ background: '#e8f3ff', color: '#1563bc', fontSize: 11.5 }}>
                      再点翻回正面
                    </span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button
                  type="button"
                  className={`btn-3d btn-3d-sm ${mark === 'again' ? 'btn-warning' : 'btn-ghost'}`}
                  onClick={() =>
                    setRememberedMap((prev) => ({ ...prev, [idx]: 'again' }))
                  }
                >
                  再看看
                </button>
                <button
                  type="button"
                  className={`btn-3d btn-3d-sm ${mark === 'known' ? 'btn-success' : 'btn-ghost'}`}
                  onClick={() =>
                    setRememberedMap((prev) => ({ ...prev, [idx]: 'known' }))
                  }
                >
                  记住啦
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>,
  );

  // 结算与陪伴页（XP/宝石/连击 + 果果庆祝/护眼提醒 + 家长饭桌 1 问）
  stage3Labels.push('结算陪伴');
  stage3Slides.push(
    <div
      key="celebration-slide"
      className="card"
      style={{
        maxWidth: 740,
        width: '100%',
        margin: '0 auto',
        padding: '26px 24px',
        borderRadius: 28,
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 16,
      }}
    >
      <MascotCompanion
        mood={breakHint ? 'rest' : 'happy'}
        size="lg"
        message={
          breakHint
            ? getGrowthMessage('rest', { minutes: Math.floor(sessionSeconds / 60) })
            : `太棒啦！你完成《${lesson.title}》三段学习！`
        }
      />

      <div className="seg-row" style={{ justifyContent: 'center', gap: 10 }}>
        <span className="stat-chip xp" style={{ fontSize: 15, padding: '8px 14px' }}>
          <Sparkles size={16} /> +{(completedReward?.xp ?? 0) + sessionXp} XP
        </span>
        <span className="stat-chip gem" style={{ fontSize: 15, padding: '8px 14px' }}>
          <Gem size={16} /> +{(completedReward?.gems ?? 0) + sessionGems} 宝石
        </span>
        <span className="stat-chip streak" style={{ fontSize: 15, padding: '8px 14px' }}>
          <Flame size={16} /> 连续 {streak} 天{bestCombo >= 2 ? ` · 最高连对 ${bestCombo}` : ''}
        </span>
      </div>

      {/* 家长饭桌 1 问 */}
      {lesson.parentPrompt && (
        <div
          style={{
            width: '100%',
            padding: '16px 18px',
            borderRadius: 20,
            background: 'linear-gradient(135deg, #fff9ec 0%, #fff1f5 100%)',
            border: '2px solid #f6cad8',
            textAlign: 'left',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
            <span style={{ fontWeight: 900, fontSize: 15, color: '#9d174d', display: 'flex', alignItems: 'center', gap: 6 }}>
              <MessageCircleHeart size={18} />
              家长饭桌 1 问
            </span>
            <button
              type="button"
              className="btn-3d btn-ghost btn-3d-sm"
              onClick={() =>
                speak(lesson.parentPrompt ?? '', { lang: 'zh-CN', rate: speechRate })
              }
            >
              <Volume2 size={14} />
              听一听
            </button>
          </div>
          <div style={{ fontSize: 15.5, fontWeight: 700, color: 'var(--ink)', lineHeight: 1.55 }}>
            {lesson.parentPrompt}
          </div>
        </div>
      )}

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginTop: 4 }}>
        <TactileButton
          variant="ghost"
          size="lg"
          className="btn-touch-lg"
          onClick={() => onBack(lesson.subject)}
        >
          返回课程地图
        </TactileButton>
        {nextLesson && (
          <TactileButton
            variant="primary"
            size="lg"
            className="btn-touch-lg"
            onClick={() => onOpenLesson(nextLesson.id)}
          >
            下一课：{nextLesson.title}
            <ArrowRight size={17} />
          </TactileButton>
        )}
      </div>
    </div>,
  );

  // ==================== Render Full-Viewport Learning Cabin ====================
  return (
    <div className="ipad-stage">
      {/* Top Compact Navigation Bar */}
      <header
        style={{
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          padding: '10px 18px',
          background: 'rgba(255, 253, 248, 0.94)',
          backdropFilter: 'blur(8px)',
          borderBottom: '2px solid var(--border)',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <button
            type="button"
            className="btn-3d btn-ghost btn-3d-sm"
            onClick={() => {
              stopTTS();
              onBack(lesson.subject);
            }}
          >
            <ArrowLeft size={16} />
            返回
          </button>
          <SubjectPill subject={lesson.subject} />
          <h1
            style={{
              margin: 0,
              fontSize: 17,
              fontWeight: 900,
              color: 'var(--ink)',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              maxWidth: 260,
            }}
          >
            {lesson.title}
          </h1>
        </div>

        {/* 3-Step Indicator */}
        <nav aria-label="学习阶段" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {(
            [
              { id: 'preview', label: '1.预习' },
              { id: 'learn', label: '2.学练' },
              { id: 'review', label: '3.复习' },
            ] as const
          ).map((step, idx) => {
            const isActive = stage === step.id;
            const isDone =
              (step.id === 'preview' && (stage !== 'preview' || previewChoice !== null)) ||
              (step.id === 'learn' && quizFinished);
            return (
              <React.Fragment key={step.id}>
                <button
                  type="button"
                  className={`btn-3d btn-3d-sm ${
                    isActive ? 'btn-primary' : isDone ? 'btn-success' : 'btn-ghost'
                  }`}
                  onClick={() => {
                    stopTTS();
                    setStage(step.id);
                  }}
                >
                  {isDone && !isActive && <CheckCircle2 size={14} />}
                  <span>{step.label}</span>
                </button>
                {idx < 2 && (
                  <span style={{ color: 'var(--ink-soft)', fontWeight: 900, fontSize: 13 }}>
                    →
                  </span>
                )}
              </React.Fragment>
            );
          })}
        </nav>

        {/* Math-exclusive Viz Lab Button */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {hasViz && (
            <button
              type="button"
              className="btn-3d btn-warning btn-3d-sm"
              onClick={() => openViz(0)}
            >
              <Compass size={16} />
              动手实验
            </button>
          )}
        </div>
      </header>

      {/* Stage Content */}
      {stage === 'preview' && (
        <main
          style={{
            flex: 1,
            minHeight: 0,
            overflowY: 'auto',
            padding: '16px 20px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div className="split-ipad" style={{ maxWidth: 1024, width: '100%' }}>
            <ConceptVisual
              visualKey={previewData.visualKey ?? lesson.visualKey}
              subject={lesson.subject}
            />

            <div
              className="card"
              style={{
                padding: '24px 24px',
                borderRadius: 26,
                borderTop: `5px solid ${meta.color}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                <span className="pill" style={{ background: meta.colorSoft, color: meta.colorDark, fontSize: 13 }}>
                  👀 课前猜一猜
                </span>
                <button
                  type="button"
                  className="btn-3d btn-ghost btn-3d-sm"
                  onClick={() => setShowPreviewHint((v) => !v)}
                >
                  <Lightbulb size={14} />
                  {showPreviewHint ? '收起提示' : '给我小提示'}
                </button>
              </div>

              <h2 style={{ margin: 0, fontSize: 23, fontWeight: 900, lineHeight: 1.4, color: 'var(--ink)' }}>
                {previewData.question}
              </h2>

              {showPreviewHint && previewData.hint && (
                <div className="tip-box" style={{ fontSize: 14.5 }}>
                  💡 {previewData.hint}
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {previewData.options.map((opt) => {
                  const picked = previewChoice === opt;
                  return (
                    <button
                      key={opt}
                      type="button"
                      className={`option-btn ${picked ? 'selected' : ''}`}
                      style={{ minHeight: 54, fontSize: 17, fontWeight: 800 }}
                      onClick={() => setPreviewChoice(opt)}
                    >
                      <span>{previewData.emoji ?? '✨'}</span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>

              {previewChoice !== null && (
                <div
                  style={{
                    padding: '14px 16px',
                    borderRadius: 18,
                    background: 'var(--success-soft)',
                    border: '2px solid #84d6ae',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}
                >
                  <MascotCompanion
                    mood="happy"
                    size="sm"
                    message="猜得真认真！好奇心是学习的超能力～"
                  />
                  <div style={{ fontSize: 15, fontWeight: 700, color: '#147a48', lineHeight: 1.55 }}>
                    揭晓：{previewData.answerReveal}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                    <TactileButton
                      variant="primary"
                      size="lg"
                      className="btn-touch-lg"
                      onClick={() => {
                        setStage('learn');
                        setDeckIndex(0);
                      }}
                    >
                      开始学练
                      <ArrowRight size={18} />
                    </TactileButton>
                  </div>
                </div>
              )}
            </div>
          </div>
        </main>
      )}

      {stage === 'learn' && (
        <CardDeck
          slides={stage2Slides}
          index={deckIndex}
          onChange={(idx) => {
            stopTTS();
            setDeckIndex(idx);
          }}
          labels={stage2Labels}
          footerExtra={
            deckIndex < quizSlideIdx ? (
              <button
                type="button"
                className="btn-3d btn-success btn-3d-sm"
                onClick={() => {
                  stopTTS();
                  setDeckIndex(quizSlideIdx);
                }}
              >
                去闯关
              </button>
            ) : quizFinished ? (
              <button
                type="button"
                className="btn-3d btn-success btn-3d-sm"
                onClick={() => {
                  stopTTS();
                  setStage('review');
                  setReviewDeckIndex(0);
                }}
              >
                去复习闪卡
              </button>
            ) : null
          }
        />
      )}

      {stage === 'review' && (
        <CardDeck
          slides={stage3Slides}
          index={reviewDeckIndex}
          onChange={(idx) => {
            stopTTS();
            setReviewDeckIndex(idx);
          }}
          labels={stage3Labels}
          footerExtra={
            reviewDeckIndex === 0 ? (
              <button
                type="button"
                className="btn-3d btn-ghost btn-3d-sm"
                onClick={() => {
                  setFlippedMap({});
                  setRememberedMap({});
                }}
              >
                <RotateCcw size={14} />
                重翻闪卡
              </button>
            ) : null
          }
        />
      )}

      {/* Drawers */}
      {currentQuestion && (
        <AITutorDrawer
          open={aiOpen}
          onClose={() => setAiOpen(false)}
          subject={lesson.subject}
          question={currentQuestion}
          userAnswer={
            currentQuestion.type === 'fill_blank' ? fillInput : selectedOption
          }
          grade={lesson.grade}
        />
      )}

      {activeViz && (
        <VizDrawer
          open={vizOpen}
          title={activeViz.label}
          href={activeViz.href}
          onClose={() => setVizOpen(false)}
        />
      )}
    </div>
  );
}
