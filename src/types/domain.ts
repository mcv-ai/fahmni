/**
 * أنواع البيانات المشتركة بين طبقة البيانات وواجهة المستخدم
 */

export interface Profile {
  id: string;
  displayName: string | null;
  educationStage: string | null;
  gradeLevel: string | null;
  favoriteSubjects: string[] | null;
  isAdmin: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProfileInput {
  displayName?: string | null;
  educationStage?: string | null;
  gradeLevel?: string | null;
  favoriteSubjects?: string[] | null;
}

export interface Lesson {
  id: string;
  userId: string;
  title: string;
  subject: string | null;
  gradeLevel: string | null;
  content: string;
  sourceType: string;
  createdAt: string;
  updatedAt: string;
}

export interface LessonInput {
  title: string;
  subject?: string | null;
  gradeLevel?: string | null;
  content: string;
}

export type StudyOutputType =
  | "explanation"
  | "summary"
  | "key_terms"
  | "ask";

export interface StudyOutput {
  id: string;
  userId: string;
  lessonId: string;
  outputType: StudyOutputType;
  content: unknown;
  modelId: string | null;
  createdAt: string;
}

export type ReviewStatus = "new" | "known" | "review";

export interface Flashcard {
  id: string;
  userId: string;
  lessonId: string;
  question: string;
  answer: string;
  position: number;
  reviewStatus: string;
  createdAt: string;
  updatedAt: string;
}

export interface FlashcardInput {
  question: string;
  answer: string;
}

export interface Quiz {
  id: string;
  userId: string;
  lessonId: string | null;
  title: string;
  difficulty: string | null;
  questionCount: number;
  createdAt: string;
}

export interface QuizQuestionFull {
  id: string;
  quizId: string;
  questionText: string;
  choices: string[];
  correctAnswerIndex: number;
  explanation: string | null;
  position: number;
}

/** نسخة آمنة للعرض على الطالب قبل التسليم — بدون الإجابة الصحيحة */
export interface SafeQuizQuestion {
  id: string;
  questionText: string;
  choices: string[];
  position: number;
}

export interface QuizQuestionInput {
  question: string;
  choices: string[];
  correctAnswerIndex: number;
  explanation: string | null;
  sourceExcerpt: string | null;
}

export interface QuizAttempt {
  id: string;
  userId: string;
  quizId: string;
  score: number;
  totalQuestions: number;
  completedAt: string;
}

export interface AttemptResultQuestion {
  questionId: string;
  questionText: string;
  choices: string[];
  correctAnswerIndex: number;
  explanation: string | null;
  selectedAnswerIndex: number;
  isCorrect: boolean;
}

export interface AttemptResult {
  attempt: QuizAttempt;
  quizTitle: string;
  questions: AttemptResultQuestion[];
}

export interface AttemptListItem extends QuizAttempt {
  quizTitle: string;
}

export interface DashboardStats {
  lessonCount: number;
  quizCount: number;
  attemptCount: number;
  averageScore: number | null;
  flashcardCount: number;
  aiUsageToday: number;
  aiDailyLimit: number;
}

export interface SessionUser {
  id: string;
  email: string;
  mode: "supabase" | "demo";
}
