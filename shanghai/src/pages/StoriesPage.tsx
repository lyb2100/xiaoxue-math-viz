import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookMarked,
  CheckCircle2,
  Languages,
  RotateCcw,
  Sparkles,
  Star,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import type { ChildProfile, Question, Story, StoryParagraph, Subject, VocabularyItem } from '../core/types';
import { getGrowthMessage } from '../core/companion';
import { ALL_STORIES, SUBJECT_META, getStoryById } from '../data';
import { speak, stopTTS, type TTSLang } from '../lib/tts';
import { AITutorDrawer } from '../components/AITutorDrawer';
import { CardDeck } from '../components/CardDeck';
import { ConceptVisual } from '../components/ConceptVisual';
import { MascotCompanion, type MascotMood } from '../components/MascotCompanion';
import { SubjectPill, TactileButton } from '../components/SubjectBadge';

export interface StoriesPageProps {
  profile: ChildProfile;
  selectedStoryId?: string;
  speechRate: number;
  onChangeSpeechRate: (rate: number) => void;
  onSelectStory: (storyId?: string) => void;
  onCompleteStory: (storyId: string, subject: Subject, stars: number) => void;
  onTrackSpeaking: (subject: Subject) => void;
}

const STORY_VISUAL_POOLS: Record<'chinese' | 'english', string[]> = {
  chinese: ['cn-poetry-scene', 'cn-story-arc', 'cn-five-senses', 'cn-diary', 'cn-metaphor-person'],
  english: ['en-greeting', 'en-food-weather', 'en-animals', 'en-family-school', 'en-phonics'],
};

function pickStoryVisual(story: Story & { subject: Subject }, pageIndex: number): string {
  const pool = story.subject === 'english' ? STORY_VISUAL_POOLS.english : STORY_VISUAL_POOLS.chinese;
  const seed = story.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return pool[(seed + pageIndex) % pool.length];
}

function chunkParagraphs(paragraphs: StoryParagraph[], size = 2): StoryParagraph[][] {
  const chunks: StoryParagraph[][] = [];
  for (let i = 0; i < paragraphs.length; i += size) {
    chunks.push(paragraphs.slice(i, i + size));
  }
  return chunks;
}

export function StoriesPage({
  profile,
  selectedStoryId,
  speechRate,
  onChangeSpeechRate,
  onSelectStory,
  onCompleteStory,
  onTrackSpeaking,
}: StoriesPageProps) {
  const [filter, setFilter] = useState<'all' | 'chinese' | 'english'>('all');
  const [showTranslation, setShowTranslation] = useState(true);
  const [slideIndex, setSlideIndex] = useState(0);
  const [activeParaKey, setActiveParaKey] = useState<string | null>(null);
  const [activeVocab, setActiveVocab] = useState<VocabularyItem | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [aiQuestion, setAiQuestion] = useState<Question | null>(null);
  const reportedStoryRef = useRef<string | null>(null);

  const story = selectedStoryId ? getStoryById(selectedStoryId) : undefined;
  const completedSet = useMemo(
    () => new Set(profile.completedStoryIds),
    [profile.completedStoryIds],
  );

  const stories = useMemo(
    () => ALL_STORIES.filter((s) => filter === 'all' || s.subject === filter),
    [filter],
  );

  // Stop any ongoing speech and reset reader UI when switching story
  useEffect(() => {
    stopTTS();
    setSlideIndex(0);
    setActiveParaKey(null);
    setActiveVocab(null);
    setAnswers({});
    setAiQuestion(null);
    reportedStoryRef.current = null;
  }, [selectedStoryId]);

  useEffect(() => {
    return () => stopTTS();
  }, []);

  const handleSlideChange = (idx: number) => {
    stopTTS();
    setActiveParaKey(null);
    setActiveVocab(null);
    setSlideIndex(idx);
  };

  if (story) {
    const lang: TTSLang = story.lang === 'en-US' ? 'en-US' : 'zh-CN';
    const isEnglish = story.subject === 'english';
    const meta = SUBJECT_META[story.subject];
    const pages = chunkParagraphs(story.paragraphs, 2);
    const totalQuestions = story.questions.length;
    const correctCount = story.questions.filter((q) => answers[q.id] === q.answer).length;
    const answeredCount = story.questions.filter((q) => Boolean(answers[q.id])).length;
    const stars =
      correctCount === totalQuestions ? 3 : correctCount >= Math.max(1, totalQuestions - 1) ? 2 : 1;

    const triggerCompleteIfReady = (nextAnswers: Record<string, string>) => {
      if (reportedStoryRef.current === story.id) return;
      const doneAll = story.questions.every((q) => Boolean(nextAnswers[q.id]));
      if (!doneAll) return;
      const okCount = story.questions.filter((q) => nextAnswers[q.id] === q.answer).length;
      const earnedStars =
        okCount === totalQuestions ? 3 : okCount >= Math.max(1, totalQuestions - 1) ? 2 : 1;
      reportedStoryRef.current = story.id;
      onCompleteStory(story.id, story.subject, earnedStars);
    };

    const readText = (text: string, key: string, rateOverride?: number) => {
      setActiveParaKey(key);
      const res = speak(text, {
        lang,
        rate: rateOverride ?? speechRate,
        onEnd: () => setActiveParaKey(null),
        onError: () => setActiveParaKey(null),
      });
      if (res.ok) onTrackSpeaking(story.subject);
    };

    const isSlow = speechRate <= 0.78;
    const toggleRate = () => {
      onChangeSpeechRate(isSlow ? 1.0 : 0.7);
    };

    // Build CardDeck slides: reading pages + 1-per-slide quiz + summary stamp slide
    const readingSlides = pages.map((pageParas, pIdx) => {
      const pageText = pageParas.map((p) => p.text).join(' ');
      const pageKey = `page-${pIdx}`;
      const isPageSpeaking = activeParaKey === pageKey;

      return (
        <div
          key={pageKey}
          className="card"
          style={{
            borderTop: `6px solid ${meta.color}`,
            padding: '16px 20px',
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div className="split-ipad" style={{ alignItems: 'start', gap: 16 }}>
            {/* Left: Picture-book visual + reading controls */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="story-visual-wrap">
                <ConceptVisual
                  visualKey={pickStoryVisual(story, pIdx)}
                  subject={story.subject}
                />
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <button
                  type="button"
                  className={`btn-3d btn-touch-lg ${isPageSpeaking ? 'btn-warning' : 'btn-primary'}`}
                  style={{ flex: 1, minWidth: 124, minHeight: 46, padding: '10px 14px', fontSize: 15 }}
                  onClick={() => readText(pageText, pageKey, speechRate)}
                >
                  <Volume2 size={17} />
                  <span>{isPageSpeaking ? '正在朗读…' : '朗读本页'}</span>
                </button>
                <button
                  type="button"
                  className={`btn-3d btn-touch-lg ${isSlow ? 'btn-warning' : 'btn-ghost'}`}
                  style={{ minWidth: 108, minHeight: 46, padding: '10px 14px', fontSize: 15 }}
                  onClick={() => {
                    onChangeSpeechRate(0.7);
                    readText(pageText, pageKey, 0.7);
                  }}
                >
                  <span>0.7x 慢读</span>
                </button>
              </div>

              {pIdx === 0 && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <MascotCompanion
                    size="sm"
                    mood="idle"
                    message={isEnglish ? '点一点句子听发音，点生词看意思！' : '跟着果果大声朗读吧！'}
                  />
                </div>
              )}
            </div>

            {/* Right: 1-2 readable paragraphs */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, justifyContent: 'flex-start' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span
                  className="pill"
                  style={{ background: meta.colorSoft, color: meta.colorDark, fontSize: 12.5 }}
                >
                  绘本第 {pIdx + 1} / {pages.length} 页
                </span>
                {isEnglish && (
                  <button
                    type="button"
                    className={`btn-3d btn-3d-sm ${showTranslation ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => setShowTranslation((v) => !v)}
                  >
                    <Languages size={14} />
                    {showTranslation ? '中英对照：开' : '中英对照：关'}
                  </button>
                )}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {pageParas.map((para, localIdx) => {
                  const key = `${pageKey}-p-${localIdx}`;
                  const active = activeParaKey === key;
                  return (
                    <div
                      key={key}
                      className={`sentence-card ${active ? 'active' : ''}`}
                      style={{
                        padding: '10px 14px',
                        borderRadius: 14,
                        cursor: 'pointer',
                      }}
                      onClick={() => readText(para.text, key)}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'flex-start' }}>
                        <div style={{ fontSize: 17.5, lineHeight: 1.55, fontWeight: 700, color: 'var(--ink)' }}>
                          {para.text}
                        </div>
                        <Volume2
                          size={18}
                          color={active ? meta.colorDark : '#978B7A'}
                          style={{ flexShrink: 0, marginTop: 4 }}
                        />
                      </div>
                      {showTranslation && para.translation && (
                        <div
                          className="muted"
                          style={{ fontSize: 13, lineHeight: 1.45, marginTop: 5, fontWeight: 600 }}
                        >
                          {para.translation}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Interactive Vocabulary Pills - full width compact bottom bar */}
          {story.vocabulary.length > 0 && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
                borderTop: '1.5px dashed var(--border)',
                paddingTop: 10,
              }}
            >
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                <span className="muted" style={{ fontSize: 12.5, fontWeight: 800 }}>
                  ✨ 点生词看释义：
                </span>
                {story.vocabulary.map((v) => {
                  const selected = activeVocab?.word === v.word;
                  return (
                    <button
                      key={v.word}
                      type="button"
                      onClick={() => {
                        setActiveVocab(selected ? null : v);
                        if (!selected && isEnglish) {
                          readText(v.word, `vocab-${v.word}`, 0.85);
                        }
                      }}
                      style={{
                        padding: '5px 13px',
                        borderRadius: 999,
                        border: `2px solid ${selected ? meta.colorDark : '#F3D5A3'}`,
                        background: selected ? meta.colorSoft : '#FFF9ED',
                        color: selected ? meta.colorDark : '#9B5B0A',
                        fontWeight: 800,
                        fontSize: 13.5,
                        cursor: 'pointer',
                      }}
                    >
                      {v.word}
                    </button>
                  );
                })}
              </div>

              {activeVocab && (
                <div
                  role="status"
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: '8px 12px',
                    borderRadius: 12,
                    border: `2px solid ${meta.color}`,
                    background: '#FFFFFF',
                    boxShadow: '0 4px 12px rgba(43, 38, 32, 0.08)',
                  }}
                >
                  <div style={{ fontSize: 14, fontWeight: 700 }}>
                    <strong style={{ color: meta.colorDark, marginRight: 6 }}>{activeVocab.word}</strong>
                    {activeVocab.meaning}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <button
                      type="button"
                      className="btn-3d btn-ghost btn-3d-sm"
                      onClick={() => readText(activeVocab.word, `vocab-${activeVocab.word}`, 0.8)}
                      aria-label={`朗读 ${activeVocab.word}`}
                    >
                      <Volume2 size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn-3d btn-ghost btn-3d-sm"
                      onClick={() => setActiveVocab(null)}
                      aria-label="关闭释义"
                    >
                      <X size={14} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      );
    });

    const quizSlides = story.questions.map((q, qIdx) => {
      const chosen = answers[q.id];
      const answered = Boolean(chosen);
      const isCorrect = chosen === q.answer;
      const mood: MascotMood = !answered ? 'thinking' : isCorrect ? 'happy' : 'encourage';
      const mascotMsg = !answered
        ? getGrowthMessage('thinking', { seed: qIdx })
        : isCorrect
          ? getGrowthMessage('happy', { combo: correctCount })
          : getGrowthMessage('encourage', { wrongCount: qIdx + 1 });

      return (
        <div
          key={q.id}
          className="card"
          style={{
            borderTop: `6px solid ${answered ? (isCorrect ? '#20A464' : '#E24A3B') : meta.color}`,
            padding: '24px 26px',
            display: 'flex',
            flexDirection: 'column',
            gap: 18,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="pill" style={{ background: meta.colorSoft, color: meta.colorDark }}>
                🎯 阅读小测 {qIdx + 1} / {totalQuestions}
              </span>
              <SubjectPill subject={story.subject} />
            </div>
            <MascotCompanion size="sm" mood={mood} message={mascotMsg} />
          </div>

          <div style={{ fontSize: 22, fontWeight: 900, lineHeight: 1.5, color: 'var(--ink)' }}>
            {q.prompt}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 12 }}>
            {(q.options ?? []).map((opt) => {
              let cls = 'option-btn';
              if (answered) {
                if (opt === q.answer) cls += ' correct';
                else if (opt === chosen) cls += ' wrong';
              }
              return (
                <button
                  key={opt}
                  type="button"
                  className={cls}
                  style={{ minHeight: 58, padding: '14px 18px', fontSize: 17, fontWeight: 800, textAlign: 'left' }}
                  disabled={answered}
                  onClick={() => {
                    const next = { ...answers, [q.id]: opt };
                    setAnswers(next);
                    triggerCompleteIfReady(next);
                  }}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {answered && (
            <div className={`feedback-box ${isCorrect ? 'ok' : 'err'}`} style={{ padding: '14px 16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <span style={{ fontWeight: 900, fontSize: 16, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  {isCorrect ? <CheckCircle2 size={18} /> : <XCircle size={18} />}
                  {isCorrect ? '答对啦！真仔细！' : `正确答案：${q.answer}`}
                </span>
                <button
                  type="button"
                  className="btn-3d btn-ghost btn-3d-sm"
                  onClick={() => setAiQuestion(q)}
                >
                  <Sparkles size={14} color="#573AC4" />
                  问问 AI 助教
                </button>
              </div>
              <div style={{ marginTop: 6, fontSize: 14.5, lineHeight: 1.6 }}>{q.explanation}</div>
            </div>
          )}
        </div>
      );
    });

    const summarySlide = (
      <div
        key="summary"
        className="card"
        style={{
          textAlign: 'center',
          padding: '32px 24px',
          background: 'linear-gradient(180deg, #FFFDF5 0%, #FFF6DA 100%)',
          border: '3px solid #F2D57C',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 16,
        }}
      >
        <MascotCompanion
          size="md"
          mood={answeredCount === totalQuestions ? 'happy' : 'thinking'}
          message={
            answeredCount === totalQuestions
              ? getGrowthMessage('happy', { combo: correctCount })
              : '还有小测题没做完哦，往前翻补齐吧！'
          }
        />

        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 10,
            padding: '10px 22px',
            borderRadius: 999,
            background: '#FFFFFF',
            border: '2.5px dashed #E8B944',
          }}
        >
          {[1, 2, 3].map((n) => (
            <Star
              key={n}
              size={38}
              fill={answeredCount === totalQuestions && n <= stars ? '#F4B218' : 'none'}
              color={answeredCount === totalQuestions && n <= stars ? '#BD8305' : '#C7BBA4'}
            />
          ))}
        </div>

        <div>
          <h2 style={{ margin: '0 0 6px', fontSize: 24, fontWeight: 900 }}>
            {answeredCount === totalQuestions ? '绘本阅读盖章完成！' : '就差最后几道小测啦'}
          </h2>
          <p className="muted" style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>
            {answeredCount === totalQuestions
              ? `答对 ${correctCount} / ${totalQuestions} 题，获得 ${stars} 颗阅读星 ⭐`
              : `已完成 ${answeredCount} / ${totalQuestions} 题`}
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12, marginTop: 6 }}>
          <TactileButton
            variant="ghost"
            size="lg"
            onClick={() => {
              stopTTS();
              setAnswers({});
              setSlideIndex(0);
              reportedStoryRef.current = null;
            }}
          >
            <RotateCcw size={16} />
            再读一遍
          </TactileButton>
          <TactileButton
            variant="primary"
            size="lg"
            onClick={() => {
              stopTTS();
              onSelectStory(undefined);
            }}
          >
            返回故事馆
          </TactileButton>
        </div>
      </div>
    );

    const slides = [...readingSlides, ...quizSlides, summarySlide];
    const labels = [
      ...pages.map((_, idx) => `绘本 ${idx + 1}`),
      ...story.questions.map((_, idx) => `小测 ${idx + 1}`),
      '星级盖章',
    ];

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
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 10,
            padding: '4px 2px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <button
              type="button"
              className="btn-3d btn-ghost btn-3d-sm"
              onClick={() => {
                stopTTS();
                onSelectStory(undefined);
              }}
            >
              <ArrowLeft size={16} />
              返回故事馆
            </button>
            <h1
              style={{
                margin: 0,
                fontSize: 20,
                fontWeight: 900,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}
            >
              {story.title}
            </h1>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn-3d btn-3d-sm ${isSlow ? 'btn-warning' : 'btn-ghost'}`}
              onClick={toggleRate}
            >
              {isSlow ? '语速 0.7x 慢' : '语速 1.0x'}
            </button>
            <SubjectPill subject={story.subject} />
            <span className="pill pill-muted">{story.level}</span>
          </div>
        </div>

        <div style={{ flex: 1, minHeight: 0 }}>
          <CardDeck
            slides={slides}
            index={slideIndex}
            onChange={handleSlideChange}
            labels={labels}
            footerExtra={
              slideIndex === slides.length - 1 ? (
                <TactileButton
                  variant="success"
                  size="sm"
                  onClick={() => {
                    stopTTS();
                    onSelectStory(undefined);
                  }}
                >
                  去读下一篇
                </TactileButton>
              ) : undefined
            }
          />
        </div>

        {aiQuestion && (
          <AITutorDrawer
            open={Boolean(aiQuestion)}
            onClose={() => setAiQuestion(null)}
            subject={story.subject}
            question={aiQuestion}
            userAnswer={answers[aiQuestion.id]}
            grade={story.grade}
          />
        )}
      </div>
    );
  }

  const readDoneCount = ALL_STORIES.filter((s) => completedSet.has(s.id)).length;
  const chineseStoriesCount = ALL_STORIES.filter((s) => s.subject === 'chinese').length;
  const englishStoriesCount = ALL_STORIES.filter((s) => s.subject === 'english').length;

  return (
    <div>
      <div
        className="page-header"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 14,
        }}
      >
        <div>
          <h1 className="page-title">分级故事馆</h1>
          <p className="page-subtitle">
            一屏一卡绘本翻页 · 朗读 / 慢读 · 点词释义 · 闯关盖章
          </p>
        </div>
        <MascotCompanion
          size="sm"
          mood={readDoneCount === ALL_STORIES.length ? 'happy' : 'idle'}
          message={
            readDoneCount === ALL_STORIES.length
              ? '全部绘本读完啦，真有毅力！'
              : `已读完 ${readDoneCount}/${ALL_STORIES.length} 篇，挑一本翻开吧！`
          }
        />
      </div>

      <div className="seg-row" style={{ marginBottom: 18 }}>
        {[
          { id: 'all', label: `全部 (${ALL_STORIES.length})` },
          { id: 'chinese', label: `📖 语文故事 (${chineseStoriesCount})` },
          { id: 'english', label: `🎧 英语故事 (${englishStoriesCount})` },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            className={`seg-btn ${filter === item.id ? 'active' : ''}`}
            onClick={() => setFilter(item.id as 'all' | 'chinese' | 'english')}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))',
          gap: 18,
        }}
      >
        {stories.map((item) => {
          const meta = SUBJECT_META[item.subject];
          const done = completedSet.has(item.id);
          return (
            <button
              key={item.id}
              type="button"
              className="card card-interactive"
              style={{
                borderTop: `6px solid ${meta.color}`,
                display: 'flex',
                flexDirection: 'column',
                gap: 12,
                textAlign: 'left',
                padding: 16,
                cursor: 'pointer',
                width: '100%',
              }}
              onClick={() => onSelectStory(item.id)}
            >
              <div style={{ width: '100%', borderRadius: 16, overflow: 'hidden' }}>
                <ConceptVisual visualKey={pickStoryVisual(item, 0)} subject={item.subject} />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%', gap: 6 }}>
                <SubjectPill subject={item.subject} />
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <span className="pill pill-muted">{item.level}</span>
                  {done && (
                    <span className="pill pill-done">
                      <CheckCircle2 size={12} /> 已盖章
                    </span>
                  )}
                </div>
              </div>

              <div style={{ fontSize: 20, fontWeight: 900, color: 'var(--ink)' }}>{item.title}</div>
              <div className="muted" style={{ fontSize: 13.5, lineHeight: 1.55 }}>
                {item.summary}
              </div>

              <div
                style={{
                  marginTop: 'auto',
                  paddingTop: 4,
                  width: '100%',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: 13,
                  fontWeight: 800,
                  color: meta.colorDark,
                }}
              >
                <span>{Math.ceil(item.paragraphs.length / 2)} 页绘本 · {item.questions.length} 题</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <BookMarked size={15} /> {done ? '重温' : '翻开'}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
