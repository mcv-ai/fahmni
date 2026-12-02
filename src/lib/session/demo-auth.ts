import crypto from "node:crypto";
import { cookies } from "next/headers";

export const DEMO_SESSION_COOKIE = "fahhemny_demo_session";

/**
 * جلسة وضع المعاينة داخل بيئة Z.ai فقط.
 * كوكي موقّع بـ HMAC — الحسابات حقيقية داخل قاعدة بيانات المعاينة المحلية
 * لكنها لا تنتقل إلى Supabase، والبريد الإلكتروني غير مفعّل في هذا الوضع.
 */

function demoSecret(): string {
  return (
    process.env.DEMO_SESSION_SECRET ??
    // سر ثابت داخل هذه البيئة فقط — مشتق من مسار قاعدة البيانات المحلية
    `demo-${crypto.createHash("sha256").update(process.env.DATABASE_URL ?? "fahhemny-local").digest("hex")}`
  );
}

export function signDemoSessionToken(userId: string): string {
  const mac = crypto
    .createHmac("sha256", demoSecret())
    .update(userId)
    .digest("base64url");
  return `${userId}.${mac}`;
}

export async function verifyDemoSessionToken(
  token: string,
): Promise<string | null> {
  const idx = token.lastIndexOf(".");
  if (idx <= 0) return null;
  const userId = token.slice(0, idx);
  const mac = token.slice(idx + 1);
  const expected = crypto
    .createHmac("sha256", demoSecret())
    .update(userId)
    .digest("base64url");
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  return userId;
}

export async function setDemoSessionCookie(userId: string) {
  const cookieStore = await cookies();
  cookieStore.set(DEMO_SESSION_COOKIE, signDemoSessionToken(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 14, // أسبوعان
  });
}

export async function clearDemoSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(DEMO_SESSION_COOKIE);
}
