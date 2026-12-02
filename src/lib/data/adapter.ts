import type {
  AttemptListItem,
  AttemptResult,
  DashboardStats,
  Flashcard,
  FlashcardInput,
  Lesson,
  LessonInput,
  Profile,
  ProfileInput,
  Quiz,
  QuizQuestionInput,
  SafeQuizQuestion,
  StudyOutput,
  StudyOutputType,
} from "@/types/domain";

/**
 * عقد طبقة البيانات — تنفذه نسختان:
 * 1. sqlite (وضع المعاينة داخل بيئة Z.ai)
 * 2. supabase (الإنتاج — مع فرض RLS على مستوى قاعدة البيانات)
 *
 * كل دالة تستقبل userId صريحًا وتفرض ملكية البيانات على السيرفر،
 * بالإضافة إلى سياسات RLS في Supabase.
 */
export interface DataAdapter {
  mode: "supabase" | "demo";

  // ===== الملف الشخصي =====
  getProfile(userId: string): Promise<Profile | null>;
  upsertProfile(userId: string, input: ProfileInput): Promise<Profile>;

  // ===== الدروس =====
  listLessons(
    userId: string,
    opts?: { search?: string; subject?: string },
  ): Promise<Lesson[]>;
  getLesson(userId: string, lessonId: string): Promise<Lesson | null>;
  createLesson(userId: string, input: LessonInput): Promise<Lesson>;
  updateLesson(
    userId: string,
    lessonId: string,
    input: LessonInput,
  ): Promise<Lesson | null>;
  deleteLesson(userId: string, lessonId: string): Promise<boolean>;
  listRecentLessons(userId: string, limit: number): Promise<Lesson[]>;

  // ===== مخرجات الدراسة (شرح/تلخيص/مصطلحات/سؤال) =====
  saveStudyOutput(
    userId: string,
    lessonId: string,
    outputType: StudyOutputType,
    content: unknown,
    modelId: string | null,
  ): Promise<StudyOutput>;
  listStudyOutputs(userId: string, lessonId: string): Promise<StudyOutput[]>;

  // ===== بطاقات المذاكرة =====
  /** استبدال بطاقات الدرس بمجموعة جديدة (إعادة التوليد تستبدل القديمة) */
  replaceFlashcards(
    userId: string,
    lessonId: string,
    cards: FlashcardInput[],
    modelId: string | null,
  ): Promise<Flashcard[]>;
  listFlashcards(userId: string, lessonId: string): Promise<Flashcard[]>;
  updateFlashcardReview(
    userId: string,
    cardId: string,
    status: "known" | "review" | "new",
  ): Promise<boolean>;
  deleteFlashcards(userId: string, lessonId: string): Promise<boolean>;

  // ===== الاختبارات =====
  createQuiz(
    userId: string,
    lessonId: string | null,
    title: string,
    difficulty: string | null,
    questions: QuizQuestionInput[],
    modelId: string | null,
  ): Promise<Quiz>;
  listQuizzes(userId: string): Promise<Array<Quiz & { lessonTitle: string | null }>>;
  getQuizMeta(userId: string, quizId: string): Promise<Quiz | null>;
  getQuizQuestionsSafe(
    userId: string,
    quizId: string,
  ): Promise<SafeQuizQuestion[] | null>;
  submitQuizAttempt(
    userId: string,
    quizId: string,
    answers: Record<string, number>,
  ): Promise<{ attemptId: string; score: number; total: number } | null>;
  getAttemptResult(
    userId: string,
    attemptId: string,
  ): Promise<AttemptResult | null>;
  listRecentAttempts(userId: string, limit: number): Promise<AttemptListItem[]>;
  deleteQuiz(userId: string, quizId: string): Promise<boolean>;

  // ===== الإحصائيات =====
  getDashboardStats(userId: string): Promise<DashboardStats>;

  // ===== الإدارة (admin) =====
  getAdminStats(): Promise<{
    userCount: number;
    lessonCount: number;
    quizCount: number;
    attemptCount: number;
  }>;

  // ===== حصة الاستخدام اليومي للـ AI =====
  getAiUsageToday(userId: string, day: string): Promise<number>;
  /**
   * يزيد العداد ذريًا ويعيد العدد الجديد.
   * يرمي AiQuotaExceededError عند تجاوز الحد اليومي.
   */
  incrementAiUsage(userId: string, day: string): Promise<number>;
}

export class AiQuotaExceededError extends Error {
  constructor() {
    super("AI_DAILY_LIMIT_REACHED");
    this.name = "AiQuotaExceededError";
  }
}
