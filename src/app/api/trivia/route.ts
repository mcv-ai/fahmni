import { NextRequest, NextResponse } from "next/server";
import { fetchTriviaQuestions, TriviaApiError } from "@/lib/trivia/opentdb";
import { signTriviaSession } from "@/lib/trivia/token";

/**
 * GET /api/trivia?amount=5|10&category=<id>&difficulty=easy|medium|hard
 * يجلب أسئلة الثقافة العامة من Open Trivia DB من السيرفر،
 * ويعيد الأسئلة بدون الإجابات الصحيحة + رمز موقّع للتسليم.
 */

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const amountRaw = sp.get("amount");
  const amount = amountRaw === "10" ? 10 : 5; // قيمتان فقط مسموحتان
  const categoryRaw = sp.get("category");
  const difficultyRaw = sp.get("difficulty");

  const category = categoryRaw && /^\d+$/.test(categoryRaw) ? Number(categoryRaw) : undefined;
  const difficulty =
    difficultyRaw === "easy" || difficultyRaw === "medium" || difficultyRaw === "hard"
      ? difficultyRaw
      : undefined;

  const clientKey =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local";

  try {
    const questions = await fetchTriviaQuestions({
      amount,
      category,
      difficulty,
      clientKey,
    });
    const token = signTriviaSession(questions);
    return NextResponse.json({
      questions: questions.map((q) => ({
        category: q.category,
        difficulty: q.difficulty,
        question: q.question,
        choices: q.choices,
      })),
      token,
      source: "Open Trivia Database",
      license: "CC BY-SA 4.0",
    });
  } catch (e) {
    if (e instanceof TriviaApiError) {
      return NextResponse.json(
        { error: "TRIVIA_API", message: e.friendlyMessage, code: e.code },
        { status: e.code === 5 ? 429 : 502 },
      );
    }
    return NextResponse.json(
      { error: "TRIVIA_UNKNOWN", message: "حدث خطأ غير متوقع — أعد المحاولة." },
      { status: 500 },
    );
  }
}
