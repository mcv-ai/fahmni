import { FlaskConical } from "lucide-react";

/** شريط توضيحي يظهر في وضع المعاينة فقط — بيانات تجريبية موسومة بوضوح */
export function DemoModeNote() {
  return (
    <div
      className="mb-5 flex items-start gap-2.5 rounded-lg border border-brand-amber/40 bg-warning/10 px-3.5 py-3 text-xs leading-relaxed text-foreground/80"
      role="note"
    >
      <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-brand-amber" aria-hidden="true" />
      <span>
        <strong>وضع المعاينة التجريبي:</strong> الحسابات والدروس تُحفظ في قاعدة بيانات
        محلية مؤقتة داخل بيئة Z.ai لتجربة المنتج كاملًا، وتُمسح عند إعادة تشغيل
        البيئة. عند ربط مشروع Supabase الخاص بك يعمل التطبيق تلقائيًا بالوضع الحقيقي
        بحسابات ودروس دائمة.
      </span>
    </div>
  );
}
