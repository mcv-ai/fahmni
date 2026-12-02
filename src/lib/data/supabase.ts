import { createServerSupabaseClient } from "@/lib/supabase/server";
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
import { AiQuotaExceededError, type DataAdapter } from "@/lib/data/adapter";
import { AI_LIMITS } from "@/lib/config";

function iso(d: Date | string): string {
  return (d instanceof Date ? d : new Date(d)).toISOString();
}

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

/** تنظيف نص البحث من رموز PostgREST الخاصة */
function sanitizeSearch(q: string): string {
  return q.replace(/[,()%\\]/g, " ").trim();
}

type Supabase = Awaited<ReturnType<typeof createServerSupabaseClient>>;

function mapProfile(row: Record<string, unknown>): Profile {
  return {
    id: String(row.id),
    displayName: (row.display_name as string | null) ?? null,
    educationStage: (row.education_stage as string | null) ?? null,
    gradeLevel: (row.grade_level as string | null) ?? null,
    favoriteSubjects: (row.favorite_subjects as string[] | null) ?? null,
    isAdmin: Boolean(row.is_admin),
    createdAt: iso(row.created_at as string),
    updatedAt: iso(row.updated_at as string),
  };
}

function mapLesson(row: Record<string, unknown>): Lesson {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    title: String(row.title),
    subject: (row.subject as string | null) ?? null,
    gradeLevel: (row.grade_level as string | null) ?? null,
    content: String(row.content ?? ""),
    sourceType: String(row.source_type ?? "pasted_text"),
    createdAt: iso(row.created_at as string),
    updatedAt: iso(row.updated_at as string),
  };
}

/**
 * تطبيق الإنتاج على Supabase PostgreSQL.
 * كل استعلام يفرض user_id — بالتوازي مع سياسات RLS على مستوى قاعدة البيانات.
 */
export const supabaseAdapter: DataAdapter = {
  mode: "supabase",

  async getProfile(userId: string) {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle();
    if (error || !data) return null;
    return mapProfile(data as Record<string, unknown>);
  },

  async upsertProfile(userId: string, input: ProfileInput) {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("profiles")
      .upsert(
        {
          id: userId,
          display_name: input.displayName ?? undefined,
          education_stage: input.educationStage ?? undefined,
          grade_level: input.gradeLevel ?? undefined,
          favorite_subjects: input.favoriteSubjects ?? undefined,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" },
      )
      .select()
      .single();
    if (error) throw new Error(error.message);
    return mapProfile(data as Record<string, unknown>);
  },

  async listLessons(userId: string, opts) {
    const supabase = await createServerSupabaseClient();
    let query = supabase
      .from("lessons")
      .select("*")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false });
    if (opts?.subject && opts.subject !== "all") {
      query = query.eq("subject", opts.subject);
    }
    if (opts?.search?.trim()) {
      const q = sanitizeSearch(opts.search.trim());
      if (q) {
        query = query.or(`title.ilike.%${q}%,content.ilike.%${q}%`);
      }
    }
    const { data, error } = await query;
    if (error) throw new Error(error.message);
    return (data as Record<string, unknown>[]).map(mapLesson);
  },

  async getLesson(userId: string, lessonId: string) {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("lessons")
      .select("*")
      .eq("id", lessonId)
      .eq("user_id", userId)
      .maybeSingle();
    if (error || !data) return null;
    return mapLesson(data as Record<string, unknown>);
  },

  async createLesson(userId: string, input: LessonInput) {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("lessons")
      .insert({
        user_id: userId,
        title: input.title,
        subject: input.subject ?? null,
        grade_level: input.gradeLevel ?? null,
        content: input.content,
        source_type: "pasted_text",
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return mapLesson(data as Record<string, unknown>);
  },

  async updateLesson(userId: string, lessonId: string, input: LessonInput) {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("lessons")
      .update({
        title: input.title,
        subject: input.subject ?? null,
        grade_level: input.gradeLevel ?? null,
        content: input.content,
        updated_at: new Date().toISOString(),
      })
      .eq("id", lessonId)
      .eq("user_id", userId)
      .select()
      .maybeSingle();
    if (error || !data) return null;
    return mapLesson(data as Record<string, unknown>);
  },

  async deleteLesson(userId: string, lessonId: string) {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase
      .from("lessons")
      .delete()
      .eq("id", lessonId)
      .eq("user_id", userId);
    return !error;
  },

  async listRecentLessons(userId: string, limit: number) {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("lessons")
      .select("*")
      .eq("user_id", userId)
      .order("updated_at", { ascending: false })
      .limit(limit);
    if (error) throw new Error(error.message);
    return (data as Record<string, unknown>[]).map(mapLesson);
  },

  async saveStudyOutput(
    userId: string,
    lessonId: string,
    outputType: StudyOutputType,
    content: unknown,
    modelId: string | null,
  ) {
    const supabase = await createServerSupabaseClient();
    // التحقق من ملكية الدرس قبل الحفظ (RLS يفرضها أيضًا)
    const lesson = await this.getLesson(userId, lessonId);
    if (!lesson) throw new Error("LESSON_NOT_FOUND");
    const { data, error } = await supabase
      .from("study_outputs")
      .insert({
        user_id: userId,
        lesson_id: lessonId,
        output_type: outputType,
        content,
        model_id: modelId,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return {
      id: String((data as Record<string, unknown>).id),
      userId,
      lessonId,
      outputType,
      content: (data as Record<string, unknown>).content,
      modelId,
      createdAt: iso((data as Record<string, unknown>).created_at as string),
    } satisfies StudyOutput;
  },

  async listStudyOutputs(userId: string, lessonId: string) {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("study_outputs")
      .select("*")
      .eq("user_id", userId)
      .eq("lesson_id", lessonId)
      .order("created_at", { ascending: false })
      .limit(30);
    if (error) throw new Error(error.message);
    return (data as Record<string, unknown>[]).map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      lessonId: String(r.lesson_id),
      outputType: r.output_type as StudyOutputType,
      content: r.content,
      modelId: (r.model_id as string | null) ?? null,
      createdAt: iso(r.created_at as string),
    }));
  },

  async replaceFlashcards(userId: string, lessonId: string, cards: FlashcardInput[], _modelId: string | null) {
    const supabase = await createServerSupabaseClient();
    const lesson = await this.getLesson(userId, lessonId);
    if (!lesson) throw new Error("LESSON_NOT_FOUND");
    // استبدال المجموعة القديمة
    await supabase
      .from("flashcards")
      .delete()
      .eq("lesson_id", lessonId)
      .eq("user_id", userId);
    const rows = cards.map((c, i) => ({
      user_id: userId,
      lesson_id: lessonId,
      question: c.question,
      answer: c.answer,
      position: i,
      review_status: "new",
    }));
    const { data, error } = await supabase
      .from("flashcards")
      .insert(rows)
      .select()
      .order("position");
    if (error) throw new Error(error.message);
    return (data as Record<string, unknown>[]).map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      lessonId: String(r.lesson_id),
      question: String(r.question),
      answer: String(r.answer),
      position: Number(r.position),
      reviewStatus: String(r.review_status),
      createdAt: iso(r.created_at as string),
      updatedAt: iso(r.updated_at as string),
    }));
  },

  async listFlashcards(userId: string, lessonId: string) {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("flashcards")
      .select("*")
      .eq("user_id", userId)
      .eq("lesson_id", lessonId)
      .order("position");
    if (error) throw new Error(error.message);
    return (data as Record<string, unknown>[]).map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      lessonId: String(r.lesson_id),
      question: String(r.question),
      answer: String(r.answer),
      position: Number(r.position),
      reviewStatus: String(r.review_status),
      createdAt: iso(r.created_at as string),
      updatedAt: iso(r.updated_at as string),
    }));
  },

  async updateFlashcardReview(userId: string, cardId: string, status: "known" | "review" | "new") {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase
      .from("flashcards")
      .update({ review_status: status, updated_at: new Date().toISOString() })
      .eq("id", cardId)
      .eq("user_id", userId);
    return !error;
  },

  async deleteFlashcards(userId: string, lessonId: string) {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase
      .from("flashcards")
      .delete()
      .eq("lesson_id", lessonId)
      .eq("user_id", userId);
    return !error;
  },

  async createQuiz(
    userId: string,
    lessonId: string | null,
    title: string,
    difficulty: string | null,
    questions: QuizQuestionInput[],
    _modelId: string | null,
  ) {
    const supabase = await createServerSupabaseClient();
    if (lessonId) {
      const lesson = await this.getLesson(userId, lessonId);
      if (!lesson) throw new Error("LESSON_NOT_FOUND");
    }
    const { data: quiz, error } = await supabase
      .from("quizzes")
      .insert({
        user_id: userId,
        lesson_id: lessonId,
        title,
        difficulty,
        question_count: questions.length,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    const quizId = String((quiz as Record<string, unknown>).id);
    const rows = questions.map((q, i) => ({
      user_id: userId,
      quiz_id: quizId,
      question_text: q.question,
      choices: q.choices,
      correct_answer_index: q.correctAnswerIndex,
      explanation: q.explanation,
      source_excerpt: q.sourceExcerpt,
      position: i,
    }));
    const { error: qErr } = await supabase.from("quiz_questions").insert(rows);
    if (qErr) throw new Error(qErr.message);
    return {
      id: quizId,
      userId,
      lessonId,
      title,
      difficulty,
      questionCount: questions.length,
      createdAt: iso((quiz as Record<string, unknown>).created_at as string),
    } satisfies Quiz;
  },

  async listQuizzes(userId: string) {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("quizzes")
      .select("*, lessons(title)")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data as Record<string, unknown>[]).map((r) => ({
      id: String(r.id),
      userId: String(r.user_id),
      lessonId: (r.lesson_id as string | null) ?? null,
      title: String(r.title),
      difficulty: (r.difficulty as string | null) ?? null,
      questionCount: Number(r.question_count),
      createdAt: iso(r.created_at as string),
      lessonTitle:
        ((r.lessons as Record<string, unknown> | null)?.title as string | null) ?? null,
    }));
  },

  async getQuizMeta(userId: string, quizId: string) {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("quizzes")
      .select("*")
      .eq("id", quizId)
      .eq("user_id", userId)
      .maybeSingle();
    if (error || !data) return null;
    const r = data as Record<string, unknown>;
    return {
      id: String(r.id),
      userId: String(r.user_id),
      lessonId: (r.lesson_id as string | null) ?? null,
      title: String(r.title),
      difficulty: (r.difficulty as string | null) ?? null,
      questionCount: Number(r.question_count),
      createdAt: iso(r.created_at as string),
    };
  },

  async getQuizQuestionsSafe(userId: string, quizId: string): Promise<SafeQuizQuestion[] | null> {
    const quiz = await this.getQuizMeta(userId, quizId);
    if (!quiz) return null;
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("quiz_questions")
      // ملاحظة أمنية: correct_answer_index لا يُطلب من قاعدة البيانات إطلاقًا هنا
      .select("id, question_text, choices, position")
      .eq("quiz_id", quizId)
      .eq("user_id", userId)
      .order("position");
    if (error) throw new Error(error.message);
    return (data as Record<string, unknown>[]).map((r) => ({
      id: String(r.id),
      questionText: String(r.question_text),
      choices: (r.choices as string[]) ?? [],
      position: Number(r.position),
    }));
  },

  async submitQuizAttempt(userId: string, quizId: string, answers: Record<string, number>) {
    const supabase = await createServerSupabaseClient();
    const quiz = await this.getQuizMeta(userId, quizId);
    if (!quiz) return null;
    // التحميل الكامل (مع الإجابات) يحدث على السيرفر فقط
    const { data: questions, error } = await supabase
      .from("quiz_questions")
      .select("id, correct_answer_index, position")
      .eq("quiz_id", quizId)
      .eq("user_id", userId)
      .order("position");
    if (error || !questions || questions.length === 0) return null;
    const qs = questions as Array<{ id: string; correct_answer_index: number }>;
    if (!qs.every((q) => answers[q.id] !== undefined)) return null;

    const results = qs.map((q) => ({
      questionId: q.id,
      selected: answers[q.id],
      correct: answers[q.id] === q.correct_answer_index,
    }));
    const score = results.filter((r) => r.correct).length;

    const { data: attempt, error: aErr } = await supabase
      .from("quiz_attempts")
      .insert({
        user_id: userId,
        quiz_id: quizId,
        score,
        total_questions: qs.length,
      })
      .select("id")
      .single();
    if (aErr) throw new Error(aErr.message);
    const attemptId = String((attempt as Record<string, unknown>).id);

    const { error: ansErr } = await supabase.from("quiz_answers").insert(
      results.map((r) => ({
        user_id: userId,
        attempt_id: attemptId,
        question_id: r.questionId,
        selected_answer_index: r.selected,
        is_correct: r.correct,
      })),
    );
    if (ansErr) throw new Error(ansErr.message);
    return { attemptId, score, total: qs.length };
  },

  async getAttemptResult(userId: string, attemptId: string) {
    const supabase = await createServerSupabaseClient();
    const { data: attempt, error } = await supabase
      .from("quiz_attempts")
      .select("*, quizzes(title)")
      .eq("id", attemptId)
      .eq("user_id", userId)
      .maybeSingle();
    if (error || !attempt) return null;
    const a = attempt as Record<string, unknown>;
    const quizId = String(a.quiz_id);

    const [{ data: answers }, { data: questions }] = await Promise.all([
      supabase
        .from("quiz_answers")
        .select("*")
        .eq("attempt_id", attemptId)
        .eq("user_id", userId),
      supabase
        .from("quiz_questions")
        .select("*")
        .eq("quiz_id", quizId)
        .eq("user_id", userId)
        .order("position"),
    ]);
    const ansList = (answers ?? []) as Record<string, unknown>[];
    const qList = (questions ?? []) as Record<string, unknown>[];

    return {
      attempt: {
        id: String(a.id),
        userId,
        quizId,
        score: Number(a.score),
        totalQuestions: Number(a.total_questions),
        completedAt: iso(a.completed_at as string),
      },
      quizTitle: ((a.quizzes as Record<string, unknown> | null)?.title as string) ?? "اختبار",
      questions: qList.map((q) => {
        const ans = ansList.find((x) => x.question_id === q.id);
        return {
          questionId: String(q.id),
          questionText: String(q.question_text),
          choices: (q.choices as string[]) ?? [],
          correctAnswerIndex: Number(q.correct_answer_index),
          explanation: (q.explanation as string | null) ?? null,
          selectedAnswerIndex: ans ? Number(ans.selected_answer_index) : -1,
          isCorrect: ans ? Boolean(ans.is_correct) : false,
        };
      }),
    } satisfies AttemptResult;
  },

  async listRecentAttempts(userId: string, limit: number) {
    const supabase = await createServerSupabaseClient();
    const { data, error } = await supabase
      .from("quiz_attempts")
      .select("*, quizzes(title)")
      .eq("user_id", userId)
      .order("completed_at", { ascending: false })
      .limit(limit);
    if (error) throw new Error(error.message);
    return (data as Record<string, unknown>[]).map((r) => ({
      id: String(r.id),
      userId,
      quizId: String(r.quiz_id),
      score: Number(r.score),
      totalQuestions: Number(r.total_questions),
      completedAt: iso(r.completed_at as string),
      quizTitle: ((r.quizzes as Record<string, unknown> | null)?.title as string) ?? "اختبار",
    }));
  },

  async deleteQuiz(userId: string, quizId: string) {
    const supabase = await createServerSupabaseClient();
    const { error } = await supabase
      .from("quizzes")
      .delete()
      .eq("id", quizId)
      .eq("user_id", userId);
    return !error;
  },

  async getDashboardStats(userId: string): Promise<DashboardStats> {
    const supabase = await createServerSupabaseClient();
    const today = todayKey();
    const [lessonsRes, quizzesRes, attemptsRes, flashcardsRes, avgRes, usageRes] =
      await Promise.all([
        supabase
          .from("lessons")
          .select("id", { count: "exact", head: true })
          .eq("user_id", userId),
        supabase
          .from("quizzes")
          .select("id", { count: "exact", head: true })
          .eq("user_id", userId),
        supabase
          .from("quiz_attempts")
          .select("id, score, total_questions", { count: "exact" })
          .eq("user_id", userId),
        supabase
          .from("flashcards")
          .select("id", { count: "exact", head: true })
          .eq("user_id", userId),
        supabase
          .from("quiz_attempts")
          .select("score, total_questions")
          .eq("user_id", userId)
          .limit(500),
        supabase
          .from("ai_usage")
          .select("count")
          .eq("user_id", userId)
          .eq("usage_date", today)
          .maybeSingle(),
      ]);

    const attemptsData = (attemptsRes.data ?? []) as Record<string, unknown>[];
    const attemptCount = attemptsRes.count ?? attemptsData.length;
    const rows = (avgRes.data ?? []) as Array<{ score: number; total_questions: number }>;
    const averageScore =
      attemptCount > 0 && rows.length > 0
        ? Math.round(
            (rows.reduce((acc, r) => acc + r.score / Math.max(1, r.total_questions), 0) /
              rows.length) *
              100,
          ) / 100
        : null;

    return {
      lessonCount: lessonsRes.count ?? 0,
      quizCount: quizzesRes.count ?? 0,
      attemptCount,
      averageScore,
      flashcardCount: flashcardsRes.count ?? 0,
      aiUsageToday: Number((usageRes.data as { count: number } | null)?.count ?? 0),
      aiDailyLimit: AI_LIMITS.dailyLimit,
    };
  },

  async getAdminStats() {
    const supabase = await createServerSupabaseClient();
    const [usersRes, lessonsRes, quizzesRes, attemptsRes] = await Promise.all([
      supabase.from("profiles").select("id", { count: "exact", head: true }),
      supabase.from("lessons").select("id", { count: "exact", head: true }),
      supabase.from("quizzes").select("id", { count: "exact", head: true }),
      supabase.from("quiz_attempts").select("id", { count: "exact", head: true }),
    ]);
    return {
      userCount: usersRes.count ?? 0,
      lessonCount: lessonsRes.count ?? 0,
      quizCount: quizzesRes.count ?? 0,
      attemptCount: attemptsRes.count ?? 0,
    };
  },

  async getAiUsageToday(userId: string, day: string) {
    const supabase = await createServerSupabaseClient();
    const { data } = await supabase
      .from("ai_usage")
      .select("count")
      .eq("user_id", userId)
      .eq("usage_date", day)
      .maybeSingle();
    return Number((data as { count: number } | null)?.count ?? 0);
  },

  async incrementAiUsage(userId: string, day: string) {
    const supabase = await createServerSupabaseClient();
    // دالة SQL ذرّية (atomic) — انظر supabase/migrations
    const { data, error } = await supabase.rpc("increment_ai_usage", {
      p_user_id: userId,
      p_usage_date: day,
      p_limit: AI_LIMITS.dailyLimit,
    });
    if (error) {
      if (error.message.includes("AI_DAILY_LIMIT_REACHED")) {
        throw new AiQuotaExceededError();
      }
      throw new Error(error.message);
    }
    return Number(data ?? 0);
  },
};

export type { Supabase };
