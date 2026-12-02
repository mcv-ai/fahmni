import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/session/current-user";
import { getData, AiQuotaExceededError } from "@/lib/data";
import { AI_LIMITS } from "@/lib/config";
import { generateStructured, activeModelId } from "@/lib/ai/provider";
import { checkPerMinuteLimit, RateLimitError, todayKey } from "@/lib/ai/quota";
import {
  explanationSchema,
  summarySchema,
  keyTermsSchema,
  askSchema,
  quizSchema,
  flashcardsSchema,
} from "@/lib/ai/schemas";
import {
  BASE_SYSTEM_PROMPT,
  EXPLANATION_PROMPT,
  SUMMARY_PROMPT,
  KEY_TERMS_PROMPT,
  ASK_PROMPT,
  QUIZ_PROMPT,
  FLASHCARDS_PROMPT,
  LEVEL_LABELS,
  SUMMARY_LENGTH_LABELS,
  DIFFICULTY_LABELS,
} from "@/lib/ai/prompts";
import { FLASHCARD_COUNT } from "@/lib/config";

/**
 * مسار موحد لميزات الدراسة بالـ AI — من السيرفر فقط.
 * العمليات: explain | summarize | key-terms | ask | quiz | flashcards
 * ملاحظة أمنية: لا تُرسل مفاتيح أو بيانات حساب للنموذج، ولا نسجل محتوى الدروس.
 */

// توليد JSON المهيكل قد يستغرق حتى ~40 ثانية مع سلسلة الاحتياط
export const maxDuration = 60;

const opSchemas = {
  explain: z.object({
    lessonId: z.string().uuid(),
    level: z.enum(["very_simple", "medium", "detailed"]).default("medium"),
  }),
  summarize: z.object({
    lessonId: z.string().uuid(),
    length: z.enum(["short", "medium"]).default("medium"),
  }),
  "key-terms": z.object({ lessonId: z.string().uuid() }),
  ask: z.object({
    lessonId: z.string().uuid(),
    question: z.string().trim().min(5).max(AI_LIMITS.askQuestionMaxChars),
  }),
  quiz: z.object({
    lessonId: z.string().uuid(),
    count: z.union([z.literal(5), z.literal(10)]).default(5),
    difficulty: z.enum(["easy", "medium", "hard"]).default("medium"),
  }),
  flashcards: z.object({ lessonId: z.string().uuid() }),
} as const;

type Op = keyof typeof opSchemas;

const OPS = Object.keys(opSchemas) as Op[];

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ op: string }> },
) {
  const { op } = await params;
  if (!OPS.includes(op as Op)) {
    return NextResponse.json(
      { error: "INVALID_OP", message: "عملية غير معروفة" },
      { status: 404 },
    );
  }

  // 1) مصادقة إلزامية — الهوية من الجلسة فقط
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "UNAUTHORIZED", message: "سجّل الدخول أولًا لاستخدام أدوات المذاكرة." },
      { status: 401 },
    );
  }

  // 2) طبقة البيانات
  const data = getData();
  if (!data) {
    return NextResponse.json(
      {
        error: "SETUP_REQUIRED",
        message: "قاعدة البيانات غير مربوطة بعد — راجع دليل الإعداد SUPABASE_SETUP.md",
      },
      { status: 503 },
    );
  }

  // 3) تحقق المدخلات
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "INVALID_BODY", message: "طلب غير صالح" },
      { status: 400 },
    );
  }
  const parsedBody = opSchemas[op as Op].safeParse(body);
  if (!parsedBody.success) {
    return NextResponse.json(
      { error: "INVALID_INPUT", message: "تحقق من البيانات المدخلة" },
      { status: 400 },
    );
  }
  const input = parsedBody.data as Record<string, unknown>;

  // 4) ملكية الدرس
  const lesson = await data.getLesson(user.id, input.lessonId as string);
  if (!lesson) {
    return NextResponse.json(
      { error: "LESSON_NOT_FOUND", message: "الدرس غير موجود أو لا تملكه" },
      { status: 404 },
    );
  }

  // 5) حدود الإدخال
  if (lesson.content.trim().length < 50) {
    return NextResponse.json(
      {
        error: "CONTENT_TOO_SHORT",
        message: "محتوى الدرس قصير جدًا لتوليد مخرجات مفيدة — أضِف محتوى أطول.",
      },
      { status: 422 },
    );
  }
  if (lesson.content.length > AI_LIMITS.maxInputChars) {
    return NextResponse.json(
      {
        error: "CONTENT_TOO_LONG",
        message: `محتوى الدرس يتجاوز الحد المسموح (${AI_LIMITS.maxInputChars.toLocaleString("ar-EG")} حرف). قسّمه إلى درسين.`,
      },
      { status: 413 },
    );
  }

  // 6) حدود الاستخدام
  try {
    checkPerMinuteLimit(user.id);
  } catch (e) {
    if (e instanceof RateLimitError) {
      return NextResponse.json(
        {
          error: "RATE_LIMITED",
          message: `انتظر ${e.retryAfterSeconds} ثانية قبل طلب آخر — حماية من الاستهلاك السريع.`,
        },
        { status: 429, headers: { "Retry-After": String(e.retryAfterSeconds) } },
      );
    }
    throw e;
  }
  const usedToday = await data.getAiUsageToday(user.id, todayKey());
  if (usedToday >= AI_LIMITS.dailyLimit) {
    return NextResponse.json(
      {
        error: "DAILY_LIMIT",
        message: `وصلت للحد اليومي (${AI_LIMITS.dailyLimit} عمليات). عد غدًا أو راجع دروسك المحفوظة في الأثناء.`,
      },
      { status: 429 },
    );
  }

  // 7) بناء الطلب وتوليد المخرج
  const lessonBlock = `معلومات الدرس:
- العنوان: ${lesson.title}
${lesson.subject ? `- المادة: ${lesson.subject}\n` : ""}${lesson.gradeLevel ? `- الصف: ${lesson.gradeLevel}\n` : ""}
نص الدرس:
"""
${lesson.content.slice(0, AI_LIMITS.maxInputChars)}
"""`;

  let system = BASE_SYSTEM_PROMPT;
  let userPrompt = "";
  let zodSchema: z.ZodType;

  switch (op as Op) {
    case "explain": {
      system = `${BASE_SYSTEM_PROMPT}\nأعد JSON بحقول: title, intro, sections (heading+body), difficult_words (word+meaning), analogy (text+note أو null), check_question (question+answer أو null), out_of_lesson_notes.`;
      userPrompt =
        EXPLANATION_PROMPT.replace(
          "{LEVEL}",
          LEVEL_LABELS[input.level as string] ?? LEVEL_LABELS.medium,
        ).replace(
          "{LENGTH_HINT}",
          input.level === "very_simple" ? "اجعل الجمل قصيرة جدًا." : "",
        ) + `\n\n${lessonBlock}`;
      zodSchema = explanationSchema;
      break;
    }
    case "summarize": {
      system = `${BASE_SYSTEM_PROMPT}\nأعد JSON بحقول: title, short_summary, key_points, key_terms (term+definition), not_found_or_uncertain.`;
      userPrompt =
        SUMMARY_PROMPT.replace(
          "{LENGTH}",
          SUMMARY_LENGTH_LABELS[input.length as string] ?? SUMMARY_LENGTH_LABELS.medium,
        ) + `\n\n${lessonBlock}`;
      zodSchema = summarySchema;
      break;
    }
    case "key-terms": {
      system = `${BASE_SYSTEM_PROMPT}\nأعد JSON بحقل واحد: terms (term+definition+example أو null).`;
      userPrompt = KEY_TERMS_PROMPT + `\n\n${lessonBlock}`;
      zodSchema = keyTermsSchema;
      break;
    }
    case "ask": {
      system = `${BASE_SYSTEM_PROMPT}\nأعد JSON بحقول: answer, found_in_lesson, related_part (أو null), note (أو null).`;
      userPrompt =
        ASK_PROMPT.replace("{QUESTION}", input.question as string) + `\n\n${lessonBlock}`;
      zodSchema = askSchema;
      break;
    }
    case "quiz": {
      system = `${BASE_SYSTEM_PROMPT}\nأعد JSON بحقول: title, questions (question + choices[4] + correct_answer_index 0..3 + explanation + source_excerpt).`;
      userPrompt =
        QUIZ_PROMPT.replace("{COUNT}", String(input.count)).replace(
          "{DIFFICULTY}",
          DIFFICULTY_LABELS[input.difficulty as string] ?? DIFFICULTY_LABELS.medium,
        ) + `\n\n${lessonBlock}`;
      zodSchema = quizSchema;
      break;
    }
    case "flashcards": {
      system = `${BASE_SYSTEM_PROMPT}\nأعد JSON بحقل واحد: cards (question + answer).`;
      userPrompt =
        FLASHCARDS_PROMPT.replace("{COUNT}", String(FLASHCARD_COUNT)) + `\n\n${lessonBlock}`;
      zodSchema = flashcardsSchema;
      break;
    }
  }

  let output: unknown;
  try {
    output = await generateStructured({ system, user: userPrompt, zodSchema });
  } catch (e) {
    const msg = (e as Error).message;
    // تسجيل تشخيصي على السيرفر فقط — لا يظهر للعميل
    console.error(
      `[ai:${op}] generation failed | region=${process.env.VERCEL_REGION ?? "?"} | model=${activeModelId()} | error=${msg}`,
      (e as Error)?.stack?.split("\n").slice(0, 4).join(" | "),
    );
    if (msg === "AI_NOT_CONFIGURED") {
      return NextResponse.json(
        {
          error: "AI_NOT_CONFIGURED",
          message:
            "لم يتم ربط مفتاح Gemini بعد — راجع GEMINI_SETUP.md لإضافته من لوحة Vercel أو ملف .env.local",
        },
        { status: 503 },
      );
    }
    return NextResponse.json(
      {
        error: "AI_GENERATION_FAILED",
        message: "تعذّر توليد المخرج الآن. حاول مرة أخرى بعد قليل.",
      },
      { status: 502 },
    );
  }

  // 8) الحفظ — الاختبارات والبطاقات تُحفظ فورًا على السيرفر
  //    (الإجابات الصحيحة لا تغادر السيرفر للعميل إطلاقًا)
  try {
    if (op === "quiz") {
      const quizOut = output as z.infer<typeof quizSchema>;
      const quiz = await data.createQuiz(
        user.id,
        lesson.id,
        quizOut.title || lesson.title,
        (input.difficulty as string) ?? "medium",
        quizOut.questions.map((q) => ({
          question: q.question,
          choices: q.choices,
          correctAnswerIndex: q.correct_answer_index,
          explanation: q.explanation,
          sourceExcerpt: q.source_excerpt,
        })),
        activeModelId(),
      );
      await data.incrementAiUsage(user.id, todayKey()).catch(() => undefined);
      return NextResponse.json({
        saved: true,
        type: "quiz",
        quizId: quiz.id,
        title: quiz.title,
        questionCount: quiz.questionCount,
        message: "تم إنشاء الاختبار وحفظه",
      });
    }

    if (op === "flashcards") {
      const cardsOut = output as z.infer<typeof flashcardsSchema>;
      const cards = await data.replaceFlashcards(
        user.id,
        lesson.id,
        cardsOut.cards.map((c) => ({ question: c.question, answer: c.answer })),
        activeModelId(),
      );
      await data.incrementAiUsage(user.id, todayKey()).catch(() => undefined);
      return NextResponse.json({
        saved: true,
        type: "flashcards",
        lessonId: lesson.id,
        count: cards.length,
        message: "تم إنشاء البطاقات واستبدال القديمة",
      });
    }
  } catch (e) {
    if (e instanceof AiQuotaExceededError) {
      return NextResponse.json(
        { error: "DAILY_LIMIT", message: "وصلت للحد اليومي." },
        { status: 429 },
      );
    }
    return NextResponse.json(
      { error: "SAVE_FAILED", message: "تم التوليد لكن فشل الحفظ — حاول مجددًا." },
      { status: 500 },
    );
  }

  // 9) شرح/تلخيص/مصطلحات/سؤال — يُعاد للعرض مع زر حفظ منفصل
  await data.incrementAiUsage(user.id, todayKey()).catch(() => undefined);
  return NextResponse.json({
    saved: false,
    type: op,
    lessonId: lesson.id,
    modelId: activeModelId(),
    output,
    remainingToday: Math.max(0, AI_LIMITS.dailyLimit - usedToday - 1),
  });
}
