import { getAppMode } from "@/lib/config";
import { sqliteAdapter } from "@/lib/data/sqlite";
import { supabaseAdapter } from "@/lib/data/supabase";
import type { DataAdapter } from "@/lib/data/adapter";

/**
 * نقطة الدخول الموحدة لطبقة البيانات.
 * - supabase: الإنتاج
 * - demo: المعاينة المحلية داخل بيئة Z.ai
 * - setup: لا قاعدة بيانات متاحة — ترجع null وتعرض الصفحات حالة الإعداد
 */
export function getData(): DataAdapter | null {
  const mode = getAppMode();
  if (mode === "supabase") return supabaseAdapter;
  if (mode === "demo") return sqliteAdapter;
  return null;
}

export function requireData(): DataAdapter {
  const data = getData();
  if (!data) {
    throw new Error("DATABASE_NOT_CONFIGURED");
  }
  return data;
}

export { AiQuotaExceededError } from "@/lib/data/adapter";
