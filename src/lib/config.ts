/**
 * فهّمني AI — إعدادات التشغيل واكتشاف وضع النظام
 *
 * أوضاع التشغيل الثلاثة:
 * 1. supabase — الإنتاج: متغيرات Supabase مضبوطة (الوضع الحقيقي الكامل)
 * 2. demo    — المعاينة داخل بيئة Z.ai: قاعدة بيانات محلية + مزود AI محلي،
 *              موسومة بوضوح كوضع تجريبي للمعاينة فقط
 * 3. setup   — لم يتم ضبط أي حساب بعد: الصفحات تعرض إرشاد الإعداد
 */

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

export function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY);
}

export const DEMO_MODE_FLAG = process.env.DEMO_MODE === "true";

export type AppMode = "supabase" | "demo" | "setup";

export function getAppMode(): AppMode {
  if (isSupabaseConfigured()) return "supabase";
  if (DEMO_MODE_FLAG) return "demo";
  return "setup";
}

export function isDemoMode(): boolean {
  return getAppMode() === "demo";
}

/** نموذج Gemini الافتراضي — مستقر ومتوثق في الوثائق الرسمية، قابل للتغيير عبر GEMINI_MODEL */
export const GEMINI_MODEL = process.env.GEMINI_MODEL ?? "gemini-3.6-flash";

/** حدود استخدام AI لكل مستخدم */
export const AI_LIMITS = {
  dailyLimit: Number(process.env.AI_DAILY_LIMIT ?? 10),
  maxInputChars: Number(process.env.AI_MAX_INPUT_CHARS ?? 12000),
  perMinute: 3,
  askQuestionMaxChars: 500,
};

/** أقصى عدد أسئلة Open Trivia DB في الطلب الواحد */
export const TRIVIA_MAX_AMOUNT = 50;

export const SUPPORT_EMAIL = process.env.NEXT_PUBLIC_SUPPORT_EMAIL ?? "";

/** المراحل الدراسية */
export const EDUCATION_STAGES = [
  { value: "primary", label: "ابتدائي" },
  { value: "preparatory", label: "إعدادي" },
  { value: "secondary", label: "ثانوي" },
  { value: "other", label: "أخرى" },
] as const;

export const STAGE_LABELS: Record<string, string> = Object.fromEntries(
  EDUCATION_STAGES.map((s) => [s.value, s.label]),
);

/** الصفوف الدراسية الشائعة في مصر (مع خيار "أخرى") */
export const GRADE_LEVELS = [
  "الصف الأول الابتدائي",
  "الصف الثاني الابتدائي",
  "الصف الثالث الابتدائي",
  "الصف الرابع الابتدائي",
  "الصف الخامس الابتدائي",
  "الصف السادس الابتدائي",
  "الصف الأول الإعدادي",
  "الصف الثاني الإعدادي",
  "الصف الثالث الإعدادي",
  "الصف الأول الثانوي",
  "الصف الثاني الثانوي",
  "الصف الثالث الثانوي",
  "أخرى",
] as const;

/** المواد الدراسية الشائعة (مع "أخرى") */
export const SUBJECTS = [
  "اللغة العربية",
  "اللغة الإنجليزية",
  "الرياضيات",
  "العلوم",
  "الدراسات الاجتماعية",
  "التاريخ",
  "الجغرافيا",
  "الفيزياء",
  "الكيمياء",
  "الأحياء",
  "الحاسب الآلي والتكنولوجيا",
  "التربية الدينية",
  "الفلسفة والمنطق",
  "الاقتصاد والإحصاء",
  "اللغة الفرنسية",
  "اللغة الألمانية",
  "أخرى",
] as const;

/** عدد بطاقات المذاكرة المولّدة افتراضيًا */
export const FLASHCARD_COUNT = 10;
