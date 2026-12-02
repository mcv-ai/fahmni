"use server";

import { z } from "zod";
import { getCurrentUser } from "@/lib/session/current-user";
import { getData } from "@/lib/data";
import { EDUCATION_STAGES, GRADE_LEVELS } from "@/lib/config";

export interface ActionResult {
  ok: boolean;
  message?: string;
}

const profileSchema = z.object({
  displayName: z.string().trim().min(2, "الاسم قصير جدًا").max(60, "الاسم طويل جدًا"),
  educationStage: z.enum(["primary", "preparatory", "secondary", "other"]),
  gradeLevel: z.string().trim().min(1).max(40),
  favoriteSubjects: z.array(z.string().max(40)).max(5).default([]),
});

/** حفظ الملف الشخصي — يستدعى من الترحيب ومن صفحة الملف */
export async function saveProfileAction(input: unknown): Promise<ActionResult> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, message: "انتهت الجلسة — سجّل الدخول من جديد" };
  }
  const data = getData();
  if (!data) {
    return { ok: false, message: "قاعدة البيانات غير مربوطة بعد" };
  }
  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message ?? "بيانات غير صالحة" };
  }
  // التحقق من القيم المسموحة
  if (!EDUCATION_STAGES.some((s) => s.value === parsed.data.educationStage)) {
    return { ok: false, message: "اختر مرحلة صحيحة" };
  }
  const knownGrades = [...GRADE_LEVELS];
  if (!knownGrades.includes(parsed.data.gradeLevel as (typeof GRADE_LEVELS)[number])) {
    return { ok: false, message: "اختر صفًا صحيحًا" };
  }
  try {
    await data.upsertProfile(user.id, {
      displayName: parsed.data.displayName,
      educationStage: parsed.data.educationStage,
      gradeLevel: parsed.data.gradeLevel,
      favoriteSubjects: parsed.data.favoriteSubjects,
    });
    return { ok: true };
  } catch {
    return { ok: false, message: "تعذّر الحفظ — أعد المحاولة" };
  }
}
