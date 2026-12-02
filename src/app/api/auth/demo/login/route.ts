import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { setDemoSessionCookie } from "@/lib/session/demo-auth";

const bodySchema = z.object({
  email: z.string().trim().email("بريد إلكتروني غير صالح"),
  password: z.string().min(1, "أدخل كلمة المرور"),
});

export async function POST(request: NextRequest) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? "بيانات غير صالحة";
    return NextResponse.json({ error: "INVALID_INPUT", message: msg }, { status: 400 });
  }
  const email = parsed.data.email.toLowerCase();
  const user = await db.demoUser.findUnique({ where: { email } });
  if (!user || !bcrypt.compareSync(parsed.data.password, user.passwordHash)) {
    return NextResponse.json(
      {
        error: "INVALID_CREDENTIALS",
        message: "البريد الإلكتروني أو كلمة المرور غير صحيحة",
      },
      { status: 401 },
    );
  }
  await setDemoSessionCookie(user.id);
  return NextResponse.json({ ok: true });
}
