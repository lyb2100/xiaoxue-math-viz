import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Eye,
  Play,
  Sparkles,
} from 'lucide-react';
import type { ChildProfile, Grade, Semester, Subject } from '../core/types';
import {
  SUBJECT_META,
  SUBJECT_ORDER,
  ZONE_META,
  getCurriculum,
  getLessonsForUnit,
  getMathVizByTopic,
} from '../data';
import { MascotCompanion } from '../components/MascotCompanion';
import { ProgressRing, SubjectIcon, TactileButton } from '../components/SubjectBadge';
import { VizDrawer } from '../components/VizDrawer';

export interface CourseMapPageProps {
  profile: ChildProfile;
  subject: Subject;
  onChangeSubject: (subject: Subject) => void;
  onChangeGradeSemester: (grade: Grade, semester: Semester) => void;
  onOpenLesson: (lessonId: string) => void;
  onTrackMathViz: () => void;
}

interface StageDotProps {
  label: string;
  done: number;
  total: number;
  color: string;
}

function StageDot({ label, done, total, color }: StageDotProps) {
  const isAll = total > 0 && done >= total;
  const isPartial = total > 0 && done > 0 && done < total;

  return (
    <span
      title={`${label}：${done}/${total}`}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        padding: '3px 9px',
        borderRadius: 999,
        fontSize: 12,
        fontWeight: 800,
        background: isAll ? `${color}1C` : isPartial ? '#FFF6E3' : '#F3EEE3',
        color: isAll ? color : isPartial ? '#B86E08' : '#8B7F6E',
        border: `1.5px solid ${isAll ? color : isPartial ? '#F0C36D' : '#DED5C5'}`,
      }}
    >
      <span
        style={{
          width: 9,
          height: 9,
          borderRadius: '50%',
          background: isAll ? color : isPartial ? '#F4B218' : '#CFC5B3',
          boxShadow: isAll ? `0 0 0 2px ${color}33` : 'none',
          flexShrink: 0,
        }}
      />
      <span>{label}</span>
    </span>
  );
}

export function CourseMapPage({
  profile,
  subject,
  onChangeSubject,
  onChangeGradeSemester,
  onOpenLesson,
  onTrackMathViz,
}: CourseMapPageProps) {
  const [drawerViz, setDrawerViz] = useState<{ title: string; href: string } | null>(null);

  const meta = SUBJECT_META[subject];
  const curriculum = getCurriculum(subject);
  const gradeData =
    curriculum.grades.find((g) => g.grade === profile.grade) ?? curriculum.grades[0];
  const semesterData =
    gradeData?.semesters.find((s) => s.semester === profile.semester) ??
    gradeData?.semesters[0];

  const previewedSet = useMemo(
    () => new Set(profile.previewedLessonIds ?? []),
    [profile.previewedLessonIds],
  );
  const completedSet = useMemo(
    () => new Set(profile.completedLessonIds ?? []),
    [profile.completedLessonIds],
  );
  const reviewedSet = useMemo(
    () => new Set(profile.reviewedLessonIds ?? []),
    [profile.reviewedLessonIds],
  );

  const openViz = (title: string, href: string) => {
    onTrackMathViz();
    setDrawerViz({ title, href });
  };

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
          <h1 className="page-title">课程地图</h1>
          <p className="page-subtitle">
            {meta.edition} · 点亮「预习 · 学练 · 复习」三颗小圆点
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <MascotCompanion
            size="sm"
            mood="idle"
            message="点开数学知识点就能同屏玩实验哦！"
          />
          {!(profile.grade === 3 && profile.semester === 1) && (
            <TactileButton
              variant="warning"
              size="sm"
              onClick={() => onChangeGradeSemester(3, 1)}
            >
              <Sparkles size={14} />
              切到三上样板
            </TactileButton>
          )}
        </div>
      </div>

      {/* Subject Tabs */}
      <div className="seg-row" style={{ marginBottom: 10 }}>
        {SUBJECT_ORDER.map((s) => {
          const sMeta = SUBJECT_META[s];
          const active = s === subject;
          return (
            <button
              key={s}
              type="button"
              className="btn-3d btn-3d-sm"
              onClick={() => onChangeSubject(s)}
              style={{
                background: active ? sMeta.color : '#FFFFFF',
                borderColor: active ? sMeta.colorDark : 'var(--border-strong)',
                color: active ? '#FFFFFF' : 'var(--ink-muted)',
                boxShadow: active
                  ? `0 3px 0 ${sMeta.colorDark}`
                  : '0 3px 0 var(--border)',
              }}
            >
              <SubjectIcon subject={s} size={15} />
              {sMeta.name}
            </button>
          );
        })}
      </div>

      {/* Compact Grade & Semester Filter */}
      <div className="seg-row" style={{ marginBottom: 18 }}>
        {([1, 2, 3, 4, 5] as Grade[]).map((g) => (
          <button
            key={g}
            type="button"
            className={`seg-btn ${profile.grade === g ? 'active' : ''}`}
            onClick={() => onChangeGradeSemester(g, profile.semester)}
          >
            {g}年级{g === 3 ? ' ★' : ''}
          </button>
        ))}
        <div style={{ width: 6 }} />
        {([1, 2] as Semester[]).map((sem) => (
          <button
            key={sem}
            type="button"
            className={`seg-btn ${profile.semester === sem ? 'active' : ''}`}
            onClick={() => onChangeGradeSemester(profile.grade, sem)}
          >
            {sem === 1 ? '上册' : '下册'}
          </button>
        ))}
      </div>

      {/* Units Vertical Path */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        {semesterData?.units.map((unit, idx) => {
          const unitLessons = getLessonsForUnit(unit.id);
          const hasLessons = unitLessons.length > 0;
          const previewedCount = unitLessons.filter((l) => previewedSet.has(l.id)).length;
          const completedCount = unitLessons.filter((l) => completedSet.has(l.id)).length;
          const reviewedCount = unitLessons.filter((l) => reviewedSet.has(l.id)).length;

          return (
            <div
              key={unit.id}
              className="card"
              style={{
                borderLeft: `6px solid ${hasLessons ? meta.color : '#D7CAB1'}`,
                background: hasLessons ? '#FFFFFF' : 'var(--surface-warm)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 14,
                  flexWrap: 'wrap',
                  marginBottom: 12,
                }}
              >
                <div style={{ flex: 1, minWidth: 220 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span
                      className="pill"
                      style={{
                        background: hasLessons ? meta.colorSoft : 'var(--bg-accent)',
                        color: hasLessons ? meta.colorDark : 'var(--ink-muted)',
                      }}
                    >
                      单元 {idx + 1}
                    </span>
                    <h2 style={{ margin: 0, fontSize: 18, fontWeight: 900 }}>{unit.title}</h2>
                    {!hasLessons && <span className="pill pill-pending">待开放</span>}
                  </div>

                  {/* 三枚小圆点状态：预习 · 学练 · 复习 */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 9 }}>
                    <StageDot label="预习" done={previewedCount} total={unitLessons.length} color="#2589F5" />
                    <StageDot label="学练" done={completedCount} total={unitLessons.length} color="#20A464" />
                    <StageDot label="复习" done={reviewedCount} total={unitLessons.length} color="#8B5CF6" />
                  </div>
                </div>

                <ProgressRing
                  value={completedCount}
                  max={Math.max(1, unitLessons.length)}
                  color={hasLessons ? meta.color : '#C7BBA4'}
                  size={50}
                  label={hasLessons ? `${completedCount}/${unitLessons.length}` : '待开放'}
                />
              </div>

              {/* Lessons list */}
              {hasLessons && (
                <div className="grid-2" style={{ marginBottom: 12 }}>
                  {unitLessons.map((lesson) => {
                    const isPrev = previewedSet.has(lesson.id);
                    const isDone = completedSet.has(lesson.id);
                    const isRev = reviewedSet.has(lesson.id);
                    return (
                      <div
                        key={lesson.id}
                        className="card-compact card-interactive"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                          border: `2px solid ${isDone ? '#84D6AE' : `${meta.color}40`}`,
                          background: isDone ? 'var(--success-soft)' : meta.colorSoft,
                        }}
                        onClick={() => onOpenLesson(lesson.id)}
                      >
                        <div style={{ minWidth: 0 }}>
                          <div
                            style={{
                              fontWeight: 800,
                              fontSize: 15,
                              display: 'flex',
                              alignItems: 'center',
                              gap: 6,
                            }}
                          >
                            {isDone ? (
                              <CheckCircle2 size={16} color="#147A48" />
                            ) : (
                              <Play size={15} color={meta.colorDark} />
                            )}
                            {lesson.title}
                          </div>
                          <div
                            className="muted"
                            style={{
                              fontSize: 12,
                              marginTop: 5,
                              display: 'flex',
                              gap: 10,
                              alignItems: 'center',
                              flexWrap: 'wrap',
                            }}
                          >
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                              <Clock size={12} /> {lesson.durationMin} 分钟
                            </span>
                            {/* 预习/学练/复习 迷你圆点 */}
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }} title="预习 / 学练 / 复习">
                              <span
                                style={{
                                  width: 8,
                                  height: 8,
                                  borderRadius: '50%',
                                  background: isPrev ? '#2589F5' : '#D5CCB9',
                                }}
                              />
                              <span
                                style={{
                                  width: 8,
                                  height: 8,
                                  borderRadius: '50%',
                                  background: isDone ? '#20A464' : '#D5CCB9',
                                }}
                              />
                              <span
                                style={{
                                  width: 8,
                                  height: 8,
                                  borderRadius: '50%',
                                  background: isRev ? '#8B5CF6' : '#D5CCB9',
                                }}
                              />
                            </span>
                          </div>
                        </div>
                        <span
                          className="btn-3d btn-3d-sm"
                          style={{
                            background: isDone ? '#20A464' : meta.color,
                            borderColor: isDone ? '#147A48' : meta.colorDark,
                            color: '#fff',
                            boxShadow: `0 2px 0 ${isDone ? '#147A48' : meta.colorDark}`,
                            flexShrink: 0,
                          }}
                        >
                          {isDone ? '复习' : '开始'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Topics Chips (math vizRef opens in VizDrawer!) */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {unit.topics.map((topic) => {
                  const mapEntry = subject === 'math' ? getMathVizByTopic(topic.id) : undefined;
                  const directHref = topic.vizRef ?? mapEntry?.links?.[0]?.href;
                  const zone = mapEntry?.links?.[0]?.zone ?? 'ordinary';
                  const zoneMeta = ZONE_META[zone];

                  return (
                    <div
                      key={topic.id}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                        padding: '6px 11px',
                        borderRadius: 12,
                        background: '#F7F2E7',
                        border: '1.5px solid var(--border)',
                        fontSize: 13,
                        fontWeight: 700,
                      }}
                    >
                      <span>{topic.title}</span>
                      {subject === 'math' && directHref && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openViz(topic.title, directHref);
                          }}
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            padding: '3px 9px',
                            borderRadius: 9,
                            background: zoneMeta.bg,
                            color: zoneMeta.color,
                            border: `1.5px solid ${zoneMeta.color}40`,
                            fontSize: 11.5,
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          <Eye size={12} />
                          同屏实验
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <VizDrawer
        open={Boolean(drawerViz)}
        title={drawerViz?.title ?? ''}
        href={drawerViz?.href ?? ''}
        onClose={() => setDrawerViz(null)}
      />
    </div>
  );
}
