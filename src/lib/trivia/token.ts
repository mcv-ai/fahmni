import crypto from "node:crypto";
import type { TriviaQuestion } from "@/lib/trivia/opentdb";

/**
 * رمز موقّع (HMAC) يحمل إجابات أسئلة الثقافة العامة حتى التسليم.
 * ملاحظة: هذا تدريب ترفيهي وليس اختبارًا رسميًا (موثق في صفحة الثقافة العامة)
 * — الرمز موقع بالسر السيرفري ولا يمكن تعديله، مع أن الإجابات فيه مشفرة base64
 * وليست سرًا عالي الأهمية وفق تصميم الخدمة نفسها.
 */

const MAX_AGE_MS = 60 * 60 * 1000; // ساعة واحدة

function secret(): string {
  return (
    process.env.TRIVIA_SECRET ??
    process.env.DEMO_SESSION_SECRET ??
    `trivia-${crypto.createHash("sha256").update(process.env.DATABASE_URL ?? "fahhemny").digest("hex")}`
  );
}

export interface TriviaSessionPayload {
  answers: number[];
  ts: number;
}

export function signTriviaSession(questions: TriviaQuestion[]): string {
  const payload: TriviaSessionPayload = {
    answers: questions.map((q) => q.correctIndex),
    ts: Date.now(),
  };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const mac = crypto.createHmac("sha256", secret()).update(body).digest("base64url");
  return `${body}.${mac}`;
}

export function verifyTriviaSession(
  token: string,
): TriviaSessionPayload | null {
  const idx = token.lastIndexOf(".");
  if (idx <= 0) return null;
  const body = token.slice(0, idx);
  const mac = token.slice(idx + 1);
  const expected = crypto
    .createHmac("sha256", secret())
    .update(body)
    .digest("base64url");
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(
      Buffer.from(body, "base64url").toString("utf-8"),
    ) as TriviaSessionPayload;
    if (Date.now() - payload.ts > MAX_AGE_MS) return null;
    if (!Array.isArray(payload.answers)) return null;
    return payload;
  } catch {
    return null;
  }
}
