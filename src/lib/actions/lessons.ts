"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/session/current-user";
import { getData } from "@/lib/data";
import { AI_LIMITS, GRADE_LEVELS, SUBJECTS } from "@/lib/config";

export interface LessonActionResult {
  ok: boolean;
  lessonId?: string;
  message?: string;
}

const lessonSchema = z.object({
  title: z.string().trim().min(3, "العنوان قصير جدًا (3 أحرف على الأقل)").max(200, "العنوان طويل جدًا"),
  subject: z.string().max(60).optional().nullable(),
  gradeLevel: z.string().max(40).optional().nullable(),
  content: z
    .string()
    .trim()
    .min(100, "المحتوى قصير جدًا — أضِف 100 حرف على الأقل حتى نقدر نساعدك فعلًا")
    .max(AI_LIMITS.maxInputChars, `المحتوى يتجاوز الحد المسموح (${AI_LIMITS.maxInputChars.toLocaleString("ar-EG")} حرف) — قسّمه إلى درسين`),
});

function validateEnumValue(value: string | null | undefined, allowed: readonly string[]): string | null | undefined {
  if (!value) return null;
  return allowed.includes(value) ? value : null;
}

export async function createLessonAction(input: unknown): Promise<LessonActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "انتهت الجلسة — سجّل الدخول من جديد" };
  const data = getData();
  if (!data) return { ok: false, message: "قاعدة البيانات غير مربوطة" };

  const parsed = lessonSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" };
  }
  const subject = validateEnumValue(parsed.data.subject, [...SUBJECTS]);
  const gradeLevel = validateEnumValue(parsed.data.gradeLevel, [...GRADE_LEVELS]);

  try {
    const lesson = await data.createLesson(user.id, {
      title: parsed.data.title,
      subject: subject ?? null,
      gradeLevel: gradeLevel ?? null,
      content: parsed.data.content,
    });
    revalidatePath("/dashboard/lessons");
    revalidatePath("/dashboard");
    return { ok: true, lessonId: lesson.id };
  } catch {
    return { ok: false, message: "تعذّر حفظ الدرس — أعد المحاولة" };
  }
}

export async function updateLessonAction(
  lessonId: string,
  input: unknown,
): Promise<LessonActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "انتهت الجلسة — سجّل الدخول من جديد" };
  const data = getData();
  if (!data) return { ok: false, message: "قاعدة البيانات غير مربوطة" };

  const parsed = lessonSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" };
  }
  const subject = validateEnumValue(parsed.data.subject, [...SUBJECTS]);
  const gradeLevel = validateEnumValue(parsed.data.gradeLevel, [...GRADE_LEVELS]);

  const updated = await data.updateLesson(user.id, lessonId, {
    title: parsed.data.title,
    subject: subject ?? null,
    gradeLevel: gradeLevel ?? null,
    content: parsed.data.content,
  });
  if (!updated) {
    return { ok: false, message: "الدرس غير موجود أو لا تملكه" };
  }
  revalidatePath(`/dashboard/lessons/${lessonId}`);
  revalidatePath("/dashboard/lessons");
  return { ok: true, lessonId };
}

export async function deleteLessonAction(lessonId: string): Promise<LessonActionResult> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "انتهت الجلسة — سجّل الدخول من جديد" };
  const data = getData();
  if (!data) return { ok: false, message: "قاعدة البيانات غير مربوطة" };

  const ok = await data.deleteLesson(user.id, lessonId);
  if (!ok) return { ok: false, message: "الدرس غير موجود أو لا تملكه" };
  revalidatePath("/dashboard/lessons");
  revalidatePath("/dashboard");
  return { ok: true };
}
