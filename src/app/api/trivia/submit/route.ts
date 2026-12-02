import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { verifyTriviaSession } from "@/lib/trivia/token";

const bodySchema = z.object({
  token: z.string().min(10).max(8000),
  answers: z.array(z.number().int().min(0).max(3)).min(1).max(50),
});

export async function POST(request: NextRequest) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  }
  const payload = verifyTriviaSession(parsed.data.token);
  if (!payload) {
    return NextResponse.json(
      {
        error: "INVALID_TOKEN",
        message: "انتهت صلاحية هذه الجلسة — ابدأ جولة أسئلة جديدة.",
      },
      { status: 400 },
    );
  }
  const { answers } = parsed.data;
  if (answers.length !== payload.answers.length) {
    return NextResponse.json(
      { error: "INVALID_INPUT", message: "عدد الإجابات لا يطابق عدد الأسئلة." },
      { status: 400 },
    );
  }
  const results = answers.map((a, i) => ({
    selectedIndex: a,
    correctIndex: payload.answers[i],
    isCorrect: a === payload.answers[i],
  }));
  const score = results.filter((r) => r.isCorrect).length;
  return NextResponse.json({ score, total: results.length, results });
}
