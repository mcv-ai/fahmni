import { z } from "zod";
import { toGeminiSchema } from "@/lib/ai/schemas";
import { GEMINI_MODEL, isDemoMode } from "@/lib/config";

/**
 * مزود توليد JSON المهيكل — من السيرفر فقط:
 * 1. Gemini الرسمي (@google/genai) عند توفر GEMINI_API_KEY — هذا مسار الإنتاج.
 * 2. مزود المعاينة المحلي (z-ai-web-dev-sdk) داخل بيئة Z.ai فقط عند غياب مفتاح
 *    Gemini، لتشغيل ميزات AI في المعاينة. يوضَّح للمالك في التوثيق أن الإنتاج
 *    يعمل عبر Gemini بمجرد ضبط GEMINI_API_KEY.
 */

export interface GenerateOptions {
  system: string;
  user: string;
  zodSchema: z.ZodType;
}

export type ProviderName = "gemini" | "zai-preview";

export function activeProviderName(): ProviderName | null {
  if (process.env.GEMINI_API_KEY) return "gemini";
  if (isDemoMode()) return "zai-preview";
  return null;
}

export function activeModelId(): string {
  if (process.env.GEMINI_API_KEY) return GEMINI_MODEL;
  return "zai-preview";
}

/**
 * سلسلة الموديلات الاحتياطية (كلها متاحة بدون فوترة):
 * 1. GEMINI_MODEL المُهيّأ (gemini-3.8-flash افتراضيًا) — الأفضل توازنًا.
 * 2. gemini-3.5-flash-lite — خفيف وسريع، يعمل عند ضغط الطلب على الأساسي.
 * 3. gemini-4-hydrogen — احتياط أخير عالي الجودة.
 * عند 503 (ضغط طلب مؤقت) نُعيد المحاولة بعد تراجع قصير، ثم ننتقل للتالي.
 */
const GEMINI_FALLBACK_MODELS = [
  "gemini-3.5-flash-lite",
  "gemini-4-hydrogen",
];

function geminiModelChain(): string[] {
  const chain = [GEMINI_MODEL, ...GEMINI_FALLBACK_MODELS];
  return [...new Set(chain)];
}

function isTransientGeminiError(message: string): boolean {
  // 503 UNAVAILABLE (ضغط طلب) | 429 (تجاوز معدل مؤقت) | مهلات الشبكة
  return /UNAVAILABLE|high demand|overload|RESOURCE_EXHAUSTED|DEADLINE_EXCEEDED|fetch failed|ETIMEDOUT|ECONNRESET|503|429|timeout/i.test(
    message,
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** إزالة أسوار كود JSON إن وُجدت ثم التحليل */
export function extractJson(text: string): unknown {
  const trimmed = text.trim();
  const fenceMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = fenceMatch ? fenceMatch[1].trim() : trimmed;
  // البحث عن أول { أو [ وآخر } أو ]
  const start = candidate.search(/[{[]/);
  const endObj = candidate.lastIndexOf("}");
  const endArr = candidate.lastIndexOf("]");
  const end = Math.max(endObj, endArr);
  if (start >= 0 && end > start) {
    return JSON.parse(candidate.slice(start, end + 1));
  }
  throw new Error("INVALID_JSON");
}

async function generateWithGemini(
  opts: GenerateOptions,
  model: string,
  correctiveHint: boolean,
): Promise<unknown> {
  const { GoogleGenAI } = await import("@google/genai");
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        role: "user",
        parts: [{ text: correctiveHint ? correctiveUserMessage(opts) : opts.user }],
      },
    ],
    config: {
      systemInstruction: opts.system,
      responseMimeType: "application/json",
      responseSchema: toGeminiSchema(opts.zodSchema) as never,
    },
  });
  const text = response.text ?? "";
  return extractJson(text);
}

function correctiveUserMessage(opts: GenerateOptions): string {
  return `${opts.user}

ملاحظة تصحيحية: ردّك السابق لم يطابق المخطط المطلوب أو لم يكن JSON صالحًا. أعد المحاولة بـ JSON صالح فقط يطابق المخطط تمامًا.`;
}

type JsonSchemaNode = Record<string, unknown>;

/** وصف مختصر مقروء لمخطط JSON — بدل لصق المخطط الخام الذي قد يردده النموذج */
export function describeJsonSchema(node: JsonSchemaNode): string {
  const type = node.type as string | undefined;
  if (type === "string") return "نص";
  if (type === "boolean") return "قيمة true أو false";
  if (type === "number" || type === "integer") return "رقم صحيح";
  if (type === "array") {
    const items = describeJsonSchema(node.items as JsonSchemaNode);
    const min = node.minItems ? ` على الأقل ${node.minItems}` : "";
    const max = node.maxItems ? ` على الأكثر ${node.maxItems}` : "";
    return `قائمة من ${items}${min}${max}`;
  }
  if (type === "object") {
    const props = node.properties as Record<string, JsonSchemaNode> | undefined;
    if (!props) return "كائن";
    const required = new Set(
      ((node.required as string[]) ?? []) as string[],
    );
    return `كائن فيه: ${Object.entries(props)
      .map(([key, value]) => {
        let desc = describeJsonSchema(value);
        if (!required.has(key) || value.nullable) desc += " (أو null)";
        return `${key} (${desc})`;
      })
      .join(", ")}`;
  }
  return "قيمة";
}

function schemaFieldsPrompt(zodSchema: z.ZodType): string {
  const raw = z.toJSONSchema(zodSchema) as JsonSchemaNode;
  const props = (raw.properties ?? {}) as Record<string, JsonSchemaNode>;
  const required = new Set(((raw.required as string[]) ?? []) as string[]);
  const lines = Object.entries(props).map(([key, value]) => {
    const desc = (value.description as string | undefined) ?? "";
    let type = describeJsonSchema(value);
    if (!required.has(key)) type += " (أو null)";
    return `- ${key}: ${type}${desc ? ` — ${desc}` : ""}`;
  });
  return `مخطط الإجابة المطلوب (أسماء الحقول بالضبط كما هي):
${lines.join("\n")}`;
}

async function generateWithZai(
  opts: GenerateOptions,
  correctiveHint: boolean,
): Promise<unknown> {
  const { default: ZAI } = await import("z-ai-web-dev-sdk");
  const zai = await ZAI.create();
  const schemaText = schemaFieldsPrompt(opts.zodSchema);

  const completion = await zai.chat.completions.create({
    messages: [
      { role: "system", content: opts.system },
      {
        role: "user",
        content: correctiveHint
          ? `${opts.user}\n\n${schemaText}\n\nملاحظة تصحيحية: ردّك السابق لم يطابق المخطط أو رددت المخطط نفسه. أعد المحاولة بـ JSON صالح يحتوي المحتوى الفعلي فقط، بالحقول المذكورة أعلاه.`
          : `${opts.user}\n\n${schemaText}\n\nمهم: اكتب JSON بالمحتوى الفعلي فقط — لا تُعد المخطط نفسه ولا تضف أي نص خارج JSON.`,
      },
    ],
  });
  const content: string = completion?.choices?.[0]?.message?.content ?? "";
  if (!content) throw new Error("EMPTY_RESPONSE");
  return extractJson(content);
}

/**
 * توليد مخرج JSON + التحقق بمخطط Zod.
 * استراتيجية الصمود: لكل موديل في السلسلة محاولتان (الثانية بتوجيه إصلاحي)،
 * مع تراجع 2 ثانية عند الأخطاء العابرة (503 ضغط طلب / 429 / مهلة)،
 * ثم الانتقال للموديل الاحتياطي التالي — دون حلقات تستهلك الحصة.
 */
export async function generateStructured(
  opts: GenerateOptions,
): Promise<unknown> {
  const provider = activeProviderName();
  if (!provider) {
    throw new Error("AI_NOT_CONFIGURED");
  }

  const models = provider === "gemini" ? geminiModelChain() : ["zai-preview"];
  let lastError: unknown = null;

  for (const model of models) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const raw =
          provider === "gemini"
            ? await generateWithGemini(opts, model, attempt > 0)
            : await generateWithZai(opts, attempt > 0);
        const parsed = opts.zodSchema.parse(raw);
        return parsed;
      } catch (e) {
        lastError = e;
        const msg = String((e as Error)?.message ?? "");
        if (e instanceof z.ZodError) continue; // إعادة محاولة واحدة بتوجيه إصلاحي
        if (msg === "INVALID_JSON" || msg === "EMPTY_RESPONSE") continue;
        if (isTransientGeminiError(msg)) {
          if (attempt === 0) await sleep(2000);
          continue; // محاولة ثانية ثم موديل تالٍ
        }
        break; // خطأ غير عابر في هذا الموديل — جرّب الموديل التالي
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error("AI_GENERATION_FAILED");
}
