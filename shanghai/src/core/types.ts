export type Subject = 'chinese' | 'math' | 'english' | 'science';

export type Grade = 1 | 2 | 3 | 4 | 5;

export type Semester = 1 | 2;

export type ReviewStatus = 'draft' | 'reviewed' | 'approved' | string;

export type QuestionType =
  | 'single_choice'
  | 'true_false'
  | 'fill_blank'
  | 'listen_choice'
  | 'match_pairs'
  | 'order_sequence'
  | 'classify_bins';

export type VizZone = 'ordinary' | 'boost' | 'game';

export type MathVizStatus = 'mapped' | 'partial' | 'missing';

export interface Topic {
  id: string;
  title: string;
  vizRef?: string;
}

export interface Unit {
  id: string;
  title: string;
  summary: string;
  topics: Topic[];
}

export interface CurriculumSemester {
  semester: Semester;
  label: string;
  units: Unit[];
}

export interface CurriculumGrade {
  grade: Grade;
  semesters: CurriculumSemester[];
}

export interface CurriculumFile {
  subject: Subject;
  name: string;
  edition: string;
  grades: CurriculumGrade[];
}

export interface KnowledgePoint {
  title: string;
  content: string;
  tip?: string;
}

export interface PassageSentence {
  text: string;
  note?: string;
  translation?: string;
}

export interface Passage {
  title?: string;
  lang?: string;
  text?: string;
  translation?: string;
  pinyin?: string;
  sentences?: PassageSentence[];
}

export interface MatchPair {
  left: string;
  right: string;
  emoji?: string;
}

export interface ClassifyBin {
  id: string;
  label: string;
  emoji?: string;
}

export interface CardAssignment {
  text: string;
  emoji?: string;
  binId: string;
}

export interface Question {
  id: string;
  type: QuestionType;
  prompt: string;
  speakText?: string;
  options?: string[];
  pairs?: MatchPair[];
  items?: string[];
  correctOrder?: string[];
  bins?: ClassifyBin[];
  cardAssignments?: CardAssignment[];
  visualKey?: string;
  answer: string;
  explanation: string;
}

export interface VizLink {
  label: string;
  href: string;
  zone?: VizZone;
}

export interface LessonPreview {
  question: string;
  visualKey?: string;
  emoji?: string;
  options: string[];
  hint: string;
  answerReveal: string;
}

export interface LessonFlashcard {
  front: string;
  back: string;
  emoji?: string;
}

export interface Lesson {
  id: string;
  unitId: string;
  title: string;
  durationMin: number;
  summary: string;
  visualKey?: string;
  preview?: LessonPreview;
  flashcards?: LessonFlashcard[];
  parentPrompt?: string;
  vizLinks?: VizLink[];
  knowledgePoints: KnowledgePoint[];
  passages?: Passage[];
  questions: Question[];
}

export interface LessonFile {
  subject: Subject;
  grade: Grade;
  semester: Semester;
  edition: string;
  reviewStatus: ReviewStatus;
  lessons: Lesson[];
}

export interface StoryParagraph {
  text: string;
  translation?: string;
}

export interface VocabularyItem {
  word: string;
  meaning: string;
}

export interface Story {
  id: string;
  unitId: string;
  title: string;
  level: string;
  lang: string;
  summary: string;
  paragraphs: StoryParagraph[];
  vocabulary: VocabularyItem[];
  questions: Question[];
}

export interface StoryFile {
  subject: Subject;
  grade: Grade;
  semester: Semester;
  reviewStatus: ReviewStatus;
  stories: Story[];
}

export interface MathVizLink {
  label: string;
  href: string;
  zone: VizZone;
}

export interface MathVizMapping {
  topicId: string;
  topicTitle: string;
  grade: Grade;
  semester: Semester;
  unitTitle: string;
  status: MathVizStatus;
  links: MathVizLink[];
}

export interface MathVizMapFile {
  edition: string;
  mappings: MathVizMapping[];
}

export interface SRSCard {
  questionId: string;
  subject: Subject;
  lessonId?: string;
  storyId?: string;
  prompt?: string;
  wrongCount: number;
  streak: number;
  intervalDays: number;
  easeFactor: number;
  lastReviewedAt: string;
  nextReviewAt: string;
  mastered?: boolean;
}

export type DailyTaskKind =
  | 'lesson'
  | 'quiz'
  | 'story'
  | 'review'
  | 'speaking'
  | 'math_viz';

export interface DailyTask {
  id: string;
  date: string;
  title: string;
  description: string;
  kind: DailyTaskKind;
  subject?: Subject;
  target: number;
  progress: number;
  completed: boolean;
  rewardXp: number;
  rewardGems: number;
}

export interface EconomyReward {
  xp: number;
  gems: number;
  streakBonus?: number;
  comboBonus?: number;
  reason?: string;
}

export type MascotMood = 'idle' | 'happy' | 'thinking' | 'encourage' | 'rest';

export interface MemoryStage {
  key: 'day1' | 'day3' | 'day7' | 'day14' | 'day30';
  label: string;
  targetDays: number;
  count: number;
  percent: number;
}

export interface ChildProfile {
  id: string;
  name: string;
  avatar: string;
  grade: Grade;
  semester: Semester;
  xp: number;
  gems: number;
  streak: number;
  lastStudyDate: string | null;
  completedLessonIds: string[];
  completedStoryIds: string[];
  previewedLessonIds?: string[];
  reviewedLessonIds?: string[];
  studyMinutesByDate?: Record<string, number>;
  lastBreakReminderAt?: string | null;
  dailyStudyMinutesGoal?: number;
  srsCards: Record<string, SRSCard>;
  dailyTasks: DailyTask[];
  dailyDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AppSettings {
  speechRate: number;
  autoSpeak: boolean;
  soundEnabled: boolean;
}

export interface AppState {
  version: number;
  activeProfileId: string | null;
  profiles: ChildProfile[];
  settings?: AppSettings;
}
