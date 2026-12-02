import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { setDemoSessionCookie } from "@/lib/session/demo-auth";

/**
 * إنشاء حساب في وضع المعاينة (بيئة Z.ai فقط).
 * الحساب حقيقي داخل قاعدة بيانات المعاينة المحلية ولا ينتقل إلى Supabase.
 */

const bodySchema = z.object({
  email: z.string().trim().email("بريد إلكتروني غير صالح"),
  password: z.string().min(6, "كلمة المرور قصيرة جدًا (6 أحرف على الأقل)"),
  displayName: z.string().trim().min(2).max(60).optional(),
});

export async function POST(request: NextRequest) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? "بيانات غير صالحة";
    return NextResponse.json({ error: "INVALID_INPUT", message: msg }, { status: 400 });
  }
  const email = parsed.data.email.toLowerCase();

  const existing = await db.demoUser.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json(
      { error: "EMAIL_TAKEN", message: "هذا البريد مسجل بالفعل — جرّب تسجيل الدخول" },
      { status: 409 },
    );
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 10);
  const user = await db.demoUser.create({
    data: {
      email,
      passwordHash,
      displayName: parsed.data.displayName ?? null,
    },
  });

  await setDemoSessionCookie(user.id);
  return NextResponse.json({ ok: true, userId: user.id });
}
