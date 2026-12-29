import chineseCurriculumJson from '../../data/curriculum/chinese.json';
import mathCurriculumJson from '../../data/curriculum/math.json';
import englishCurriculumJson from '../../data/curriculum/english.json';
import scienceCurriculumJson from '../../data/curriculum/science.json';

import mathVizMapJson from '../../data/math-viz-map.json';

import type {
  CurriculumFile,
  Grade,
  Lesson,
  LessonFile,
  MathVizMapFile,
  MathVizMapping,
  Question,
  Semester,
  Story,
  StoryFile,
  Subject,
  VizZone,
} from '../core/types';

export const SUBJECT_ORDER: Subject[] = ['chinese', 'math', 'english', 'science'];

export interface SubjectMeta {
  id: Subject;
  name: string;
  shortName: string;
  edition: string;
  color: string;
  colorDark: string;
  colorSoft: string;
  tagline: string;
  emoji: string;
}

export const SUBJECT_META: Record<Subject, SubjectMeta> = {
  chinese: {
    id: 'chinese',
    name: '语文',
    shortName: '语文',
    edition: '统编版五四学制',
    color: '#E24A3B',
    colorDark: '#B53225',
    colorSoft: '#FDEBE8',
    tagline: '词句积累 · 跟读朗诵 · 趣味阅读',
    emoji: '📖',
  },
  math: {
    id: 'math',
    name: '数学',
    shortName: '数学',
    edition: '沪教版五四学制',
    color: '#2589F5',
    colorDark: '#1563BC',
    colorSoft: '#E8F3FF',
    tagline: '图形算理 · 动手实验 · 巧算闯关',
    emoji: '🧮',
  },
  english: {
    id: 'english',
    name: '英语',
    shortName: '英语',
    edition: '沪教牛津上海版',
    color: '#F5931E',
    colorDark: '#C66E08',
    colorSoft: '#FFF3E2',
    tagline: '自然拼读 · 情景对话 · 双语故事',
    emoji: '🎧',
  },
  science: {
    id: 'science',
    name: '科学',
    shortName: '科学',
    edition: '上海小学科学',
    color: '#20A464',
    colorDark: '#147A48',
    colorSoft: '#E5F7EE',
    tagline: '生活观察 · 动手实验 · 探究思维',
    emoji: '🔬',
  },
};

export const AVATAR_OPTIONS = ['🐼', '🐰', '🦊', '🐱', '🐶', '🐨', '🦁', '🐸', '🐧', '🦄'];

export const CURRICULA: Record<Subject, CurriculumFile> = {
  chinese: chineseCurriculumJson as CurriculumFile,
  math: mathCurriculumJson as CurriculumFile,
  english: englishCurriculumJson as CurriculumFile,
  science: scienceCurriculumJson as CurriculumFile,
};

const lessonModules = import.meta.glob<LessonFile>('../../data/lessons/*.json', {
  eager: true,
  import: 'default',
});

const storyModules = import.meta.glob<StoryFile>('../../data/stories/*.json', {
  eager: true,
  import: 'default',
});

function sortBySubjectGradeSemester<T extends { subject: Subject; grade: Grade; semester: Semester }>(
  a: T,
  b: T,
): number {
  const subjectDiff = SUBJECT_ORDER.indexOf(a.subject) - SUBJECT_ORDER.indexOf(b.subject);
  if (subjectDiff !== 0) return subjectDiff;
  if (a.grade !== b.grade) return a.grade - b.grade;
  return a.semester - b.semester;
}

export const LESSON_FILES: LessonFile[] = Object.values(lessonModules).sort(
  sortBySubjectGradeSemester,
);

export const STORY_FILES: StoryFile[] = Object.values(storyModules).sort(
  sortBySubjectGradeSemester,
);

export const MATH_VIZ_MAP: MathVizMapFile = mathVizMapJson as MathVizMapFile;

export const ZONE_META: Record<VizZone, { label: string; color: string; bg: string }> = {
  ordinary: { label: '基础探究', color: '#1563BC', bg: '#E8F3FF' },
  boost: { label: '拔高拓展', color: '#9B41B8', bg: '#F6EAFB' },
  game: { label: '趣味游戏', color: '#C66E08', bg: '#FFF3E2' },
};

export interface LessonEntry extends Lesson {
  subject: Subject;
  grade: Grade;
  semester: Semester;
  edition: string;
  reviewStatus: string;
}

export interface StoryEntry extends Story {
  subject: Subject;
  grade: Grade;
  semester: Semester;
  reviewStatus: string;
}

export const ALL_LESSONS: LessonEntry[] = LESSON_FILES.flatMap((file) =>
  file.lessons.map((lesson) => ({
    ...lesson,
    subject: file.subject,
    grade: file.grade,
    semester: file.semester,
    edition: file.edition,
    reviewStatus: file.reviewStatus,
  })),
);

export const ALL_STORIES: StoryEntry[] = STORY_FILES.flatMap((file) =>
  file.stories.map((story) => ({
    ...story,
    subject: file.subject,
    grade: file.grade,
    semester: file.semester,
    reviewStatus: file.reviewStatus,
  })),
);

const lessonByIdMap = new Map<string, LessonEntry>(
  ALL_LESSONS.map((lesson) => [lesson.id, lesson]),
);

const storyByIdMap = new Map<string, StoryEntry>(
  ALL_STORIES.map((story) => [story.id, story]),
);

const lessonsByUnitMap = new Map<string, LessonEntry[]>();
for (const lesson of ALL_LESSONS) {
  const list = lessonsByUnitMap.get(lesson.unitId) ?? [];
  list.push(lesson);
  lessonsByUnitMap.set(lesson.unitId, list);
}

export interface QuestionLookup {
  question: Question;
  subject: Subject;
  sourceTitle: string;
  lessonId?: string;
  storyId?: string;
}

const questionLookupMap = new Map<string, QuestionLookup>();
for (const lesson of ALL_LESSONS) {
  for (const question of lesson.questions) {
    questionLookupMap.set(question.id, {
      question,
      subject: lesson.subject,
      sourceTitle: lesson.title,
      lessonId: lesson.id,
    });
  }
}
for (const story of ALL_STORIES) {
  for (const question of story.questions) {
    questionLookupMap.set(question.id, {
      question,
      subject: story.subject,
      sourceTitle: story.title,
      storyId: story.id,
    });
  }
}

const mathVizByTopicMap = new Map<string, MathVizMapping>(
  MATH_VIZ_MAP.mappings.map((m) => [m.topicId, m]),
);

export function getCurriculum(subject: Subject): CurriculumFile {
  return CURRICULA[subject];
}

export function getLessonsForUnit(unitId: string): LessonEntry[] {
  return lessonsByUnitMap.get(unitId) ?? [];
}

export function getLessonById(lessonId: string): LessonEntry | undefined {
  return lessonByIdMap.get(lessonId);
}

export function getStoryById(storyId: string): StoryEntry | undefined {
  return storyByIdMap.get(storyId);
}

export function getStoriesBySubject(subject?: Subject): StoryEntry[] {
  if (!subject) return ALL_STORIES;
  return ALL_STORIES.filter((s) => s.subject === subject);
}

export function getQuestionLookup(questionId: string): QuestionLookup | undefined {
  return questionLookupMap.get(questionId);
}

export function getMathVizByTopic(topicId: string): MathVizMapping | undefined {
  return mathVizByTopicMap.get(topicId);
}

export function getNextLessonInSubject(currentLessonId: string): LessonEntry | undefined {
  const current = lessonByIdMap.get(currentLessonId);
  if (!current) return undefined;
  const sameSubject = ALL_LESSONS.filter((l) => l.subject === current.subject);
  const idx = sameSubject.findIndex((l) => l.id === currentLessonId);
  if (idx >= 0 && idx + 1 < sameSubject.length) {
    return sameSubject[idx + 1];
  }
  return undefined;
}

export function getSubjectLessonProgress(
  subject: Subject,
  completedLessonIds: string[],
  grade?: Grade,
  semester?: Semester,
): { completed: number; total: number } {
  const set = new Set(completedLessonIds);
  const filtered = ALL_LESSONS.filter(
    (l) =>
      l.subject === subject &&
      (grade === undefined || l.grade === grade) &&
      (semester === undefined || l.semester === semester),
  );
  return {
    completed: filtered.filter((l) => set.has(l.id)).length,
    total: filtered.length,
  };
}
