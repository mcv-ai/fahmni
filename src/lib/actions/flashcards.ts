"use server";

import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/session/current-user";
import { getData } from "@/lib/data";

export async function deleteFlashcardsAction(
  lessonId: string,
): Promise<{ ok: boolean; message?: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, message: "انتهت الجلسة — سجّل الدخول من جديد" };
  const data = getData();
  if (!data) return { ok: false, message: "قاعدة البيانات غير مربوطة" };
  const ok = await data.deleteFlashcards(user.id, lessonId);
  if (!ok) return { ok: false, message: "البطاقات غير موجودة" };
  revalidatePath("/dashboard/flashcards");
  revalidatePath(`/dashboard/lessons/${lessonId}`);
  return { ok: true };
}
