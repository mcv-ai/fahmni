import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/session/current-user";
import { getData } from "@/lib/data";
import {
  explanationSchema,
  summarySchema,
  keyTermsSchema,
  askSchema,
} from "@/lib/ai/schemas";

/**
 * حفظ مخرج دراسة (شرح/تلخيص/مصطلحات/سؤال) بعد طلب المستخدم صراحةً.
 * المحتوى يُعاد التحقق منه بمخطط Zod قبل الحفظ.
 */

const outputSchemas = {
  explanation: explanationSchema,
  summary: summarySchema,
  key_terms: keyTermsSchema,
  ask: askSchema,
};

const bodySchema = z.object({
  lessonId: z.string().uuid(),
  outputType: z.enum(["explanation", "summary", "key_terms", "ask"]),
  content: z.unknown(),
  modelId: z.string().max(80).optional(),
});

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "UNAUTHORIZED", message: "سجّل الدخول أولًا" }, { status: 401 });
  }
  const data = getData();
  if (!data) {
    return NextResponse.json({ error: "SETUP_REQUIRED" }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_BODY" }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_INPUT" }, { status: 400 });
  }
  const { lessonId, outputType, content, modelId } = parsed.data;

  // التحقق من ملكية الدرس
  const lesson = await data.getLesson(user.id, lessonId);
  if (!lesson) {
    return NextResponse.json(
      { error: "LESSON_NOT_FOUND", message: "الدرس غير موجود أو لا تملكه" },
      { status: 404 },
    );
  }

  // إعادة التحقق من شكل المحتوى قبل الحفظ
  const schemaCheck = outputSchemas[outputType].safeParse(content);
  if (!schemaCheck.success) {
    return NextResponse.json(
      { error: "INVALID_CONTENT", message: "شكل المحتوى غير صالح للحفظ" },
      { status: 422 },
    );
  }

  try {
    const saved = await data.saveStudyOutput(
      user.id,
      lessonId,
      outputType,
      schemaCheck.data,
      modelId ?? null,
    );
    return NextResponse.json({ saved: true, id: saved.id });
  } catch {
    return NextResponse.json(
      { error: "SAVE_FAILED", message: "تعذّر الحفظ" },
      { status: 500 },
    );
  }
}
