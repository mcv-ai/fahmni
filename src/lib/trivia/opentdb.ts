/**
 * تكامل Open Trivia DB — https://opentdb.com/api.php
 * - لا يتطلب مفتاح API
 * - حد المعدل: طلب واحد كل 5 ثوانٍ لكل IP (مفروض على السيرفر)
 * - فك ترميز base64 ثم HTML entities قبل العرض
 */

export interface TriviaQuestionRaw {
  category: string;
  type: string;
  difficulty: string;
  question: string;
  correct_answer: string;
  incorrect_answers: string[];
}

export interface TriviaQuestion {
  category: string;
  difficulty: string;
  question: string;
  choices: string[];
  correctIndex: number;
}

const API_BASE = "https://opentdb.com/api.php";
const CATEGORY_API = "https://opentdb.com/api_category.php";

/** آخر وقت طلب لكل IP — لفرض تباعد 5 ثوانٍ */
const lastRequestAt = new Map<string, number>();

export class TriviaApiError extends Error {
  constructor(public code: number, public friendlyMessage: string) {
    super(`OPENTDB_${code}`);
    this.name = "TriviaApiError";
  }
}

function decodeBase64(s: string): string {
  try {
    return Buffer.from(s, "base64").toString("utf-8");
  } catch {
    return s;
  }
}

/** فك HTML entities الشائعة والرقمية */
export function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#039;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&ldquo;/g, "«")
    .replace(/&rdquo;/g, "»")
    .replace(/&hellip;/g, "…");
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** فرض تباعد 5 ثوانٍ بين طلبات كل IP وفق وثائق Open Trivia DB */
export function enforceRateSpacing(clientKey: string): void {
  const now = Date.now();
  const last = lastRequestAt.get(clientKey) ?? 0;
  const elapsed = now - last;
  if (elapsed < 5500) {
    throw new TriviaApiError(5, "طلبات متقاربة — انتظر بضع ثوانٍ ثم جرّب مرة أخرى.");
  }
  lastRequestAt.set(clientKey, now);
}

export interface FetchTriviaOptions {
  amount: number;
  category?: number;
  difficulty?: "easy" | "medium" | "hard";
  clientKey: string;
}

export async function fetchTriviaQuestions(
  opts: FetchTriviaOptions,
): Promise<TriviaQuestion[]> {
  enforceRateSpacing(opts.clientKey);

  const params = new URLSearchParams({
    amount: String(opts.amount),
    encode: "base64",
  });
  if (opts.category) params.set("category", String(opts.category));
  if (opts.difficulty) params.set("difficulty", opts.difficulty);

  let json: { response_code: number; results: TriviaQuestionRaw[] };
  // حتى 3 محاولات للأخطاء الشبكية فقط (فشل TCP/انقطاع مؤقت) — لا نعيد محاولة 429 أو أخطاء HTTP
  const MAX_ATTEMPTS = 3;
  let lastNetworkError: unknown = null;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8_000);
    try {
      const res = await fetch(`${API_BASE}?${params.toString()}`, {
        signal: controller.signal,
        headers: { "User-Agent": "FahhemnyAI/1.0 (educational app)" },
        cache: "no-store",
      });
      if (res.status === 429) {
        throw new TriviaApiError(5, "الخدمة مشغولة الآن — انتظر ثوانٍ وأعد المحاولة.");
      }
      if (!res.ok) {
        throw new TriviaApiError(2, "تعذّر الوصول لخدمة الأسئلة العامة الآن.");
      }
      json = (await res.json()) as { response_code: number; results: TriviaQuestionRaw[] };
      break; // نجاح — اخرج من حلقة المحاولات
    } catch (e) {
      if (e instanceof TriviaApiError) throw e;
      lastNetworkError = e;
      if (attempt < MAX_ATTEMPTS) {
        // مهلة قصيرة بين المحاولات لتفادي ضغط الخدمة
        await new Promise((r) => setTimeout(r, 900));
        continue;
      }
      if ((e as Error).name === "AbortError") {
        throw new TriviaApiError(2, "انتهت مهلة الاتصال بخدمة الأسئلة العامة.");
      }
      throw new TriviaApiError(2, "خطأ في الشبكة — تأكد من الاتصال ثم أعد المحاولة.");
    } finally {
      clearTimeout(timeout);
    }
  }
  if (!json) {
    // نظريًا لا يصل هنا، لكن للحفاظ على أنواع TypeScript الدقيقة
    throw new TriviaApiError(
      2,
      `خطأ في الشبكة — تأكد من الاتصال ثم أعد المحاولة. (${String(
        (lastNetworkError as Error | null)?.message ?? "unknown",
      ).slice(0, 60)})`,
    );
  }

  switch (json.response_code) {
    case 0:
      break;
    case 1:
      throw new TriviaApiError(1, "لا توجد أسئلة كافية بهذه الفئة والإعدادات — جرّب فئة أو صعوبة أخرى.");
    case 2:
      throw new TriviaApiError(2, "معاملات غير صالحة للطلب.");
    case 3:
    case 4:
      throw new TriviaApiError(3, "تعذّر جلب أسئلة جديدة الآن — أعد المحاولة.");
    case 5:
      throw new TriviaApiError(5, "طلبات متقاربة جدًا — انتظر 5 ثوانٍ وأعد المحاولة.");
    default:
      throw new TriviaApiError(2, "استجابة غير متوقعة من الخدمة.");
  }

  return json.results.map((r) => {
    const question = decodeHtmlEntities(decodeBase64(r.question));
    const correct = decodeHtmlEntities(decodeBase64(r.correct_answer));
    const incorrect = r.incorrect_answers.map((x) => decodeHtmlEntities(decodeBase64(x)));
    const all = shuffle([correct, ...incorrect]);
    return {
      category: decodeHtmlEntities(decodeBase64(r.category)),
      difficulty: decodeBase64(r.difficulty),
      question,
      choices: all,
      correctIndex: all.indexOf(correct),
    };
  });
}

let categoriesCache: { at: number; data: Array<{ id: number; name: string }> } | null =
  null;

export async function fetchTriviaCategories(): Promise<
  Array<{ id: number; name: string }>
> {
  if (categoriesCache && Date.now() - categoriesCache.at < 24 * 3600_000) {
    return categoriesCache.data;
  }
  try {
    const res = await fetch(CATEGORY_API, { cache: "no-store" });
    if (!res.ok) return categoriesCache?.data ?? [];
    const json = (await res.json()) as {
      trivia_categories: Array<{ id: number; name: string }>;
    };
    categoriesCache = { at: Date.now(), data: json.trivia_categories ?? [] };
    return categoriesCache.data;
  } catch {
    return categoriesCache?.data ?? [];
  }
}
