import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/session/current-user";
import { getData } from "@/lib/data";

/**
 * تسليم محاولة اختبار — التصحيح على السيرفر فقط.
 * الإجابات الصحيحة لم تغادر السيرفر قبل هذه اللحظة.
 */

const bodySchema = z.object({
  answers: z.record(z.string().uuid(), z.number().int().min(0).max(3)),
});

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }
  const data = getData();
  if (!data) {
    return NextResponse.json({ error: "SETUP_REQUIRED" }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await _request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  }

  const result = await data.submitQuizAttempt(user.id, id, parsed.data.answers);
  if (!result) {
    return NextResponse.json(
      { error: "SUBMIT_FAILED", message: "تأكد من الإجابة عن كل الأسئلة قبل التسليم." },
      { status: 400 },
    );
  }
  return NextResponse.json(result);
}
