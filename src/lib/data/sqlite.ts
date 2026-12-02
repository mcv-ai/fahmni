import { db } from "@/lib/db";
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
import {
  AiQuotaExceededError,
  type DataAdapter,
} from "@/lib/data/adapter";
import { AI_LIMITS } from "@/lib/config";

function iso(d: Date | string): string {
  return (d instanceof Date ? d : new Date(d)).toISOString();
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

type DbLesson = {
  id: string;
  userId: string;
  title: string;
  subject: string | null;
  gradeLevel: string | null;
  content: string;
  sourceType: string;
  createdAt: Date;
  updatedAt: Date;
};

function mapLesson(l: DbLesson): Lesson {
  return {
    id: l.id,
    userId: l.userId,
    title: l.title,
    subject: l.subject,
    gradeLevel: l.gradeLevel,
    content: l.content,
    sourceType: l.sourceType,
    createdAt: iso(l.createdAt),
    updatedAt: iso(l.updatedAt),
  };
}

/** تطبيق وضع المعاينة على قاعدة SQLite المحلية (Prisma) */
export const sqliteAdapter: DataAdapter = {
  mode: "demo",

  async getProfile(userId: string) {
    const u = await db.demoUser.findUnique({ where: { id: userId } });
    if (!u) return null;
    return {
      id: u.id,
      displayName: u.displayName,
      educationStage: u.educationStage,
      gradeLevel: u.gradeLevel,
      favoriteSubjects: u.favoriteSubjects ? JSON.parse(u.favoriteSubjects) : null,
      isAdmin: u.isAdmin,
      createdAt: iso(u.createdAt),
      updatedAt: iso(u.updatedAt),
    };
  },

  async upsertProfile(userId: string, input: ProfileInput) {
    const u = await db.demoUser.update({
      where: { id: userId },
      data: {
        displayName: input.displayName ?? undefined,
        educationStage: input.educationStage ?? undefined,
        gradeLevel: input.gradeLevel ?? undefined,
        favoriteSubjects: input.favoriteSubjects ? JSON.stringify(input.favoriteSubjects) : undefined,
      },
    });
    return {
      id: u.id,
      displayName: u.displayName,
      educationStage: u.educationStage,
      gradeLevel: u.gradeLevel,
      favoriteSubjects: u.favoriteSubjects ? JSON.parse(u.favoriteSubjects) : null,
      isAdmin: u.isAdmin,
      createdAt: iso(u.createdAt),
      updatedAt: iso(u.updatedAt),
    } satisfies Profile;
  },

  async listLessons(userId: string, opts) {
    const where: Record<string, unknown> = { userId };
    if (opts?.subject && opts.subject !== "all") {
      where.subject = opts.subject;
    }
    if (opts?.search?.trim()) {
      const q = opts.search.trim();
      // OR على العنوان أو المحتوى
      Object.assign(where, {
        OR: [{ title: { contains: q } }, { content: { contains: q } }],
      });
      delete where.subject; // البحث يغلب التصفية
    }
    const rows = await db.demoLesson.findMany({
      where: where as never,
      orderBy: { updatedAt: "desc" },
    });
    return rows.map(mapLesson);
  },

  async getLesson(userId: string, lessonId: string) {
    const row = await db.demoLesson.findFirst({
      where: { id: lessonId, userId },
    });
    return row ? mapLesson(row) : null;
  },

  async createLesson(userId: string, input: LessonInput) {
    const row = await db.demoLesson.create({
      data: {
        userId,
        title: input.title,
        subject: input.subject ?? null,
        gradeLevel: input.gradeLevel ?? null,
        content: input.content,
      },
    });
    return mapLesson(row);
  },

  async updateLesson(userId: string, lessonId: string, input: LessonInput) {
    const existing = await db.demoLesson.findFirst({
      where: { id: lessonId, userId },
    });
    if (!existing) return null;
    const row = await db.demoLesson.update({
      where: { id: lessonId },
      data: {
        title: input.title,
        subject: input.subject ?? null,
        gradeLevel: input.gradeLevel ?? null,
        content: input.content,
      },
    });
    return mapLesson(row);
  },

  async deleteLesson(userId: string, lessonId: string) {
    const existing = await db.demoLesson.findFirst({
      where: { id: lessonId, userId },
    });
    if (!existing) return false;
    await db.demoLesson.delete({ where: { id: lessonId } });
    return true;
  },

  async listRecentLessons(userId: string, limit: number) {
    const rows = await db.demoLesson.findMany({
      where: { userId },
      orderBy: { updatedAt: "desc" },
      take: limit,
    });
    return rows.map(mapLesson);
  },

  async saveStudyOutput(
    userId: string,
    lessonId: string,
    outputType: StudyOutputType,
    content: unknown,
    modelId: string | null,
  ) {
    const lesson = await db.demoLesson.findFirst({
      where: { id: lessonId, userId },
    });
    if (!lesson) throw new Error("LESSON_NOT_FOUND");
    const row = await db.demoStudyOutput.create({
      data: {
        userId,
        lessonId,
        outputType,
        content: JSON.stringify(content),
        modelId,
      },
    });
    return {
      id: row.id,
      userId: row.userId,
      lessonId: row.lessonId,
      outputType: row.outputType as StudyOutputType,
      content: JSON.parse(row.content),
      modelId: row.modelId,
      createdAt: iso(row.createdAt),
    } satisfies StudyOutput;
  },

  async listStudyOutputs(userId: string, lessonId: string) {
    const rows = await db.demoStudyOutput.findMany({
      where: { userId, lessonId },
      orderBy: { createdAt: "desc" },
    });
    return rows.map((r) => ({
      id: r.id,
      userId: r.userId,
      lessonId: r.lessonId,
      outputType: r.outputType as StudyOutputType,
      content: JSON.parse(r.content),
      modelId: r.modelId,
      createdAt: iso(r.createdAt),
    }));
  },

  async replaceFlashcards(userId: string, lessonId: string, cards: FlashcardInput[], _modelId: string | null) {
    const lesson = await db.demoLesson.findFirst({
      where: { id: lessonId, userId },
    });
    if (!lesson) throw new Error("LESSON_NOT_FOUND");
    await db.demoFlashcard.deleteMany({ where: { lessonId } });
    const rows = await db.demoFlashcard.createMany({
      data: cards.map((c, i) => ({
        userId,
        lessonId,
        question: c.question,
        answer: c.answer,
        position: i,
      })),
    });
    if (rows.count === 0) return [];
    const created = await db.demoFlashcard.findMany({
      where: { lessonId },
      orderBy: { position: "asc" },
    });
    return created.map((r) => ({
      id: r.id,
      userId: r.userId,
      lessonId: r.lessonId,
      question: r.question,
      answer: r.answer,
      position: r.position,
      reviewStatus: r.reviewStatus,
      createdAt: iso(r.createdAt),
      updatedAt: iso(r.updatedAt),
    }));
  },

  async listFlashcards(userId: string, lessonId: string) {
    const rows = await db.demoFlashcard.findMany({
      where: { lessonId, userId },
      orderBy: { position: "asc" },
    });
    return rows.map((r) => ({
      id: r.id,
      userId: r.userId,
      lessonId: r.lessonId,
      question: r.question,
      answer: r.answer,
      position: r.position,
      reviewStatus: r.reviewStatus,
      createdAt: iso(r.createdAt),
      updatedAt: iso(r.updatedAt),
    }));
  },

  async updateFlashcardReview(userId: string, cardId: string, status: "known" | "review" | "new") {
    const card = await db.demoFlashcard.findFirst({
      where: { id: cardId, userId },
    });
    if (!card) return false;
    await db.demoFlashcard.update({
      where: { id: cardId },
      data: { reviewStatus: status },
    });
    return true;
  },

  async deleteFlashcards(userId: string, lessonId: string) {
    const lesson = await db.demoLesson.findFirst({
      where: { id: lessonId, userId },
    });
    if (!lesson) return false;
    await db.demoFlashcard.deleteMany({ where: { lessonId } });
    return true;
  },

  async createQuiz(
    userId: string,
    lessonId: string | null,
    title: string,
    difficulty: string | null,
    questions: QuizQuestionInput[],
    _modelId: string | null,
  ) {
    if (lessonId) {
      const lesson = await db.demoLesson.findFirst({
        where: { id: lessonId, userId },
      });
      if (!lesson) throw new Error("LESSON_NOT_FOUND");
    }
    const quiz = await db.demoQuiz.create({
      data: {
        userId,
        lessonId,
        title,
        difficulty,
        questionCount: questions.length,
        questions: {
          create: questions.map((q, i) => ({
            questionText: q.question,
            choices: JSON.stringify(q.choices),
            correctAnswerIndex: q.correctAnswerIndex,
            explanation: q.explanation,
            sourceExcerpt: q.sourceExcerpt,
            position: i,
          })),
        },
      },
      include: { questions: true },
    });
    return {
      id: quiz.id,
      userId: quiz.userId,
      lessonId: quiz.lessonId,
      title: quiz.title,
      difficulty: quiz.difficulty,
      questionCount: quiz.questionCount,
      createdAt: iso(quiz.createdAt),
    } satisfies Quiz;
  },

  async listQuizzes(userId: string) {
    const quizzes = await db.demoQuiz.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: { lesson: { select: { title: true } } },
    });
    return quizzes.map((q) => ({
      id: q.id,
      userId: q.userId,
      lessonId: q.lessonId,
      title: q.title,
      difficulty: q.difficulty,
      questionCount: q.questionCount,
      createdAt: iso(q.createdAt),
      lessonTitle: q.lesson?.title ?? null,
    }));
  },

  async getQuizMeta(userId: string, quizId: string) {
    const q = await db.demoQuiz.findFirst({ where: { id: quizId, userId } });
    if (!q) return null;
    return {
      id: q.id,
      userId: q.userId,
      lessonId: q.lessonId,
      title: q.title,
      difficulty: q.difficulty,
      questionCount: q.questionCount,
      createdAt: iso(q.createdAt),
    };
  },

  async getQuizQuestionsSafe(userId: string, quizId: string) {
    const quiz = await db.demoQuiz.findFirst({ where: { id: quizId, userId } });
    if (!quiz) return null;
    const questions = await db.demoQuizQuestion.findMany({
      where: { quizId },
      orderBy: { position: "asc" },
    });
    // ملاحظة أمنية: لا نرسل correctAnswerIndex للعميل إطلاقًا قبل التسليم
    return questions.map((q) => ({
      id: q.id,
      questionText: q.questionText,
      choices: JSON.parse(q.choices) as string[],
      position: q.position,
    }));
  },

  async submitQuizAttempt(userId: string, quizId: string, answers: Record<string, number>) {
    const quiz = await db.demoQuiz.findFirst({ where: { id: quizId, userId } });
    if (!quiz) return null;
    const questions = await db.demoQuizQuestion.findMany({
      where: { quizId },
      orderBy: { position: "asc" },
    });
    if (questions.length === 0) return null;
    // كل الأسئلة يجب أن تكون مجابَة
    if (!questions.every((q) => answers[q.id] !== undefined)) return null;

    const results = questions.map((q) => ({
      questionId: q.id,
      selected: answers[q.id],
      correct: answers[q.id] === q.correctAnswerIndex,
    }));
    const score = results.filter((r) => r.correct).length;

    const attempt = await db.demoQuizAttempt.create({
      data: {
        userId,
        quizId,
        score,
        totalQuestions: questions.length,
        answers: {
          create: results.map((r) => ({
            questionId: r.questionId,
            selectedAnswerIndex: r.selected,
            isCorrect: r.correct,
          })),
        },
      },
    });
    return { attemptId: attempt.id, score, total: questions.length };
  },

  async getAttemptResult(userId: string, attemptId: string) {
    const attempt = await db.demoQuizAttempt.findFirst({
      where: { id: attemptId, userId },
      include: { quiz: { select: { title: true } } },
    });
    if (!attempt) return null;
    const answers = await db.demoQuizAnswer.findMany({
      where: { attemptId },
    });
    const questionRows = await db.demoQuizQuestion.findMany({
      where: { quizId: attempt.quizId },
      orderBy: { position: "asc" },
    });
    const questions = questionRows.map((q) => {
      const a = answers.find((x) => x.questionId === q.id);
      return {
        questionId: q.id,
        questionText: q.questionText,
        choices: JSON.parse(q.choices) as string[],
        correctAnswerIndex: q.correctAnswerIndex,
        explanation: q.explanation,
        selectedAnswerIndex: a?.selectedAnswerIndex ?? -1,
        isCorrect: a?.isCorrect ?? false,
      };
    });
    return {
      attempt: {
        id: attempt.id,
        userId: attempt.userId,
        quizId: attempt.quizId,
        score: attempt.score,
        totalQuestions: attempt.totalQuestions,
        completedAt: iso(attempt.completedAt),
      },
      quizTitle: attempt.quiz.title,
      questions,
    } satisfies AttemptResult;
  },

  async listRecentAttempts(userId: string, limit: number) {
    const attempts = await db.demoQuizAttempt.findMany({
      where: { userId },
      orderBy: { completedAt: "desc" },
      take: limit,
      include: { quiz: { select: { title: true } } },
    });
    return attempts.map((a) => ({
      id: a.id,
      userId: a.userId,
      quizId: a.quizId,
      score: a.score,
      totalQuestions: a.totalQuestions,
      completedAt: iso(a.completedAt),
      quizTitle: a.quiz.title,
    }));
  },

  async deleteQuiz(userId: string, quizId: string) {
    const quiz = await db.demoQuiz.findFirst({ where: { id: quizId, userId } });
    if (!quiz) return false;
    await db.demoQuiz.delete({ where: { id: quizId } });
    return true;
  },

  async getDashboardStats(userId: string): Promise<DashboardStats> {
    const [lessonCount, quizCount, attemptCount, flashcardCount, usage] =
      await Promise.all([
        db.demoLesson.count({ where: { userId } }),
        db.demoQuiz.count({ where: { userId } }),
        db.demoQuizAttempt.count({ where: { userId } }),
        db.demoFlashcard.count({ where: { userId } }),
        db.demoAiUsage.findUnique({
          where: { userId_usageDate: { userId, usageDate: todayKey() } },
        }),
      ]);
    const aggRows = await db.demoQuizAttempt.findMany({
      where: { userId },
      select: { score: true, totalQuestions: true },
    });
    return {
      lessonCount,
      quizCount,
      attemptCount,
      averageScore:
        attemptCount > 0 && aggRows.length > 0
          ? Math.round(
              (aggRows.reduce((acc, r) => acc + r.score / Math.max(1, r.totalQuestions), 0) /
                aggRows.length) *
                100,
            ) / 100
          : null,
      flashcardCount,
      aiUsageToday: usage?.count ?? 0,
      aiDailyLimit: AI_LIMITS.dailyLimit,
    };
  },

  async getAdminStats() {
    const [userCount, lessonCount, quizCount, attemptCount] = await Promise.all([
      db.demoUser.count(),
      db.demoLesson.count(),
      db.demoQuiz.count(),
      db.demoQuizAttempt.count(),
    ]);
    return { userCount, lessonCount, quizCount, attemptCount };
  },

  async getAiUsageToday(userId: string, day: string) {
    const row = await db.demoAiUsage.findUnique({
      where: { userId_usageDate: { userId, usageDate: day } },
    });
    return row?.count ?? 0;
  },

  async incrementAiUsage(userId: string, day: string) {
    const current = await this.getAiUsageToday(userId, day);
    if (current >= AI_LIMITS.dailyLimit) throw new AiQuotaExceededError();
    const row = await db.demoAiUsage.upsert({
      where: { userId_usageDate: { userId, usageDate: day } },
      create: { userId, usageDate: day, count: 1 },
      update: { count: { increment: 1 } },
    });
    return row.count;
  },
};
