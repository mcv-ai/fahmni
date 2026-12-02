import { z } from "zod";

/**
 * مخططات Zod لمخرجات الذكاء الاصطناعي — تُستخدم للتحقق من كل مخرج قبل حفظه أو عرضه.
 */

export const explanationSchema = z.object({
  title: z.string().describe("عنوان الشرح"),
  intro: z.string().describe("مقدمة بسيطة تمهّد للدرس في سطرين"),
  sections: z
    .array(
      z.object({
        heading: z.string().describe("عنوان فرعي للفقرة"),
        body: z.string().describe("شرح الفقرة بأسلوب مبسط"),
      }),
    )
    .min(2)
    .max(8)
    .describe("فقرات الشرح"),
  difficult_words: z
    .array(
      z.object({
        word: z.string().describe("المصطلح الصعب"),
        meaning: z.string().describe("معناه المبسط"),
      }),
    )
    .max(10)
    .describe("الكلمات والمصطلحات الصعبة"),
  analogy: z
    .object({
      text: z.string().describe("تشبيه من الحياة اليومية"),
      note: z.string().describe("ملاحظة أن التشبيه للتقريب فقط"),
    })
    .nullable()
    .describe("تشبيه مبسط يوضح الفكرة، أو null إذا لم يفِد"),
  check_question: z
    .object({
      question: z.string().describe("سؤال سريع للتحقق من الفهم"),
      answer: z.string().describe("إجابته"),
    })
    .nullable()
    .describe("سؤال فهم في النهاية أو null"),
  out_of_lesson_notes: z
    .array(z.string())
    .describe("أي معلومة عامة أضيفت خارج نص الدرس، أو مصفوفة فارغة"),
});

export const summarySchema = z.object({
  title: z.string().describe("عنوان الملخص"),
  short_summary: z.string().describe("ملخص قصير من فقرة واحدة"),
  key_points: z.array(z.string()).min(3).max(10).describe("أهم النقاط"),
  key_terms: z
    .array(
      z.object({
        term: z.string().describe("المصطلح"),
        definition: z.string().describe("تعريفه المبسط"),
      }),
    )
    .max(10)
    .describe("أهم المصطلحات"),
  not_found_or_uncertain: z
    .array(z.string())
    .describe("أشياء غير موجودة أو غير مؤكدة في الدرس، أو مصفوفة فارغة"),
});

export const keyTermsSchema = z.object({
  terms: z
    .array(
      z.object({
        term: z.string().describe("المصطلح"),
        definition: z.string().describe("تعريف مبسط مستخرج من الدرس"),
        example: z.string().nullable().describe("مثال من الدرس أو null"),
      }),
    )
    .min(3)
    .max(12)
    .describe("المصطلحات"),
});

export const askSchema = z.object({
  question: z.string().optional().describe("سؤال الطالب — يُدمج عند الحفظ"),
  answer: z.string().describe("الإجابة على سؤال الطالب"),
  found_in_lesson: z
    .boolean()
    .describe("هل الإجابة موجودة في نص الدرس؟"),
  related_part: z
    .string()
    .nullable()
    .describe("مقتطف قصير من الدرس يدعم الإجابة، أو null"),
  note: z
    .string()
    .nullable()
    .describe("ملاحظة إضافية إن كانت المعلومة عامة خارج الدرس، أو null"),
});

export const quizSchema = z.object({
  title: z.string().describe("عنوان الاختبار"),
  questions: z
    .array(
      z.object({
        question: z.string().describe("نص السؤال"),
        choices: z.array(z.string()).length(4).describe("أربع اختيارات"),
        correct_answer_index: z.number().int().min(0).max(3),
        explanation: z.string().describe("تفسير الإجابة الصحيحة"),
        source_excerpt: z.string().describe("مقتطف قصير من الدرس مصدر السؤال"),
      }),
    )
    .min(4)
    .max(10)
    .describe("أسئلة الاختبار"),
});

export const flashcardsSchema = z.object({
  cards: z
    .array(
      z.object({
        question: z.string().describe("وجه البطاقة: سؤال قصير"),
        answer: z.string().describe("ظهر البطاقة: إجابة قصيرة"),
      }),
    )
    .min(4)
    .max(12)
    .describe("البطاقات"),
});

export type ExplanationOutput = z.infer<typeof explanationSchema>;
export type SummaryOutput = z.infer<typeof summarySchema>;
export type KeyTermsOutput = z.infer<typeof keyTermsSchema>;
export type AskOutput = z.infer<typeof askSchema>;
export type QuizOutput = z.infer<typeof quizSchema>;
export type FlashcardsOutput = z.infer<typeof flashcardsSchema>;

// ===== تحويل إلى responseSchema المتوافق مع Gemini =====

type JsonSchemaNode = Record<string, unknown>;

/** إزالة المفاتيح غير المدعومة في Gemini responseSchema وإضافة propertyOrdering */
function sanitize(node: JsonSchemaNode): JsonSchemaNode {
  const out: JsonSchemaNode = {};
  const allowed = ["type", "description", "properties", "required", "items", "enum"];
  for (const key of Object.keys(node)) {
    if (allowed.includes(key)) {
      out[key] = node[key];
    }
  }
  if (node.type === "object" && node.properties && !out.propertyOrdering) {
    out.propertyOrdering = Object.keys(node.properties as JsonSchemaNode);
    const props: JsonSchemaNode = {};
    for (const [k, v] of Object.entries(node.properties as JsonSchemaNode)) {
      props[k] = sanitize(v as JsonSchemaNode);
    }
    out.properties = props;
  }
  if (node.items) {
    out.items = sanitize(node.items as JsonSchemaNode);
  }
  return out;
}

export function toGeminiSchema(zodSchema: z.ZodType): JsonSchemaNode {
  const raw = z.toJSONSchema(zodSchema) as JsonSchemaNode;
  return sanitize(raw);
}
