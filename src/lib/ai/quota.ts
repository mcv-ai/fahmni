import { AI_LIMITS } from "@/lib/config";

/**
 * حدود استخدام AI لكل مستخدم:
 * - حد يومي: عبر جدول ai_usage (ذاوي في قاعدة البيانات، ذرّي في Supabase)
 * - حد في الدقيقة: عدّاد في الذاكرة (كافٍ للاستخدام الحالي — موثق في SECURITY_NOTES)
 */

const minuteBuckets = new Map<string, number[]>();

export class RateLimitError extends Error {
  constructor(public retryAfterSeconds: number) {
    super("RATE_LIMITED");
    this.name = "RateLimitError";
  }
}

export function checkPerMinuteLimit(userId: string): void {
  const now = Date.now();
  const windowMs = 60_000;
  const timestamps = (minuteBuckets.get(userId) ?? []).filter(
    (t) => now - t < windowMs,
  );
  if (timestamps.length >= AI_LIMITS.perMinute) {
    const oldest = timestamps[0];
    const retryAfter = Math.ceil((windowMs - (now - oldest)) / 1000);
    throw new RateLimitError(Math.max(1, retryAfter));
  }
  timestamps.push(now);
  minuteBuckets.set(userId, timestamps);
  // تنظيف دوري خفيف
  if (minuteBuckets.size > 500) {
    for (const [key, ts] of minuteBuckets) {
      if (ts.every((t) => now - t >= windowMs)) minuteBuckets.delete(key);
    }
  }
}

export function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}
