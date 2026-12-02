import { Database, KeyRound, Settings } from "lucide-react";
import { Logo } from "@/components/shared/brand";

/**
 * تُعرض عندما لم يتم ربط Supabase بعد ولا يعمل وضع المعاينة.
 * تشرح للمالك بالضبط ما يجب ضبطه — بدون أي بيانات وهمية.
 */
export function SetupRequired({ context = "app" }: { context?: "app" | "auth" | "data" }) {
  const contextText =
    context === "auth"
      ? "تسجيل الدخول والحسابات"
      : context === "data"
        ? "حفظ الدروس والنتائج"
        : "هذه الصفحة";

  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-10">
      <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-8 text-center shadow-sm">
        <div className="mb-6 flex justify-center">
          <Logo href={null} />
        </div>
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-secondary">
          <Settings className="h-6 w-6 text-secondary-foreground/80" aria-hidden="true" />
        </div>
        <h1 className="text-xl font-bold text-foreground">خطوة إعداد واحدة تفصلك عن البداية</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {contextText} يحتاج ربط حساب Supabase خاص بك. الكود جاهز بالكامل — يلزم فقط
          ضبط متغيري البيئة.
        </p>

        <ol className="mx-auto mt-6 space-y-3 text-right">
          <li className="flex items-start gap-3 rounded-lg border border-border bg-muted/40 p-3 text-sm">
            <Database className="mt-0.5 h-4 w-4 shrink-0 text-brand-blue" aria-hidden="true" />
            <span>
              أنشئ مشروعًا مجانيًا على{" "}
              <span className="font-latin font-medium">supabase.com</span> ثم نفّذ ملفات{" "}
              <span className="font-latin font-medium text-foreground">supabase/migrations</span>{" "}
              داخل محرر SQL (الترتيب موثق في{" "}
              <span className="font-latin font-medium text-foreground">SUPABASE_SETUP.md</span>).
            </span>
          </li>
          <li className="flex items-start gap-3 rounded-lg border border-border bg-muted/40 p-3 text-sm">
            <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-brand-teal" aria-hidden="true" />
            <span>
              ضع قيم{" "}
              <span className="font-latin font-medium text-foreground">
                NEXT_PUBLIC_SUPABASE_URL
              </span>{" "}
              و{" "}
              <span className="font-latin font-medium text-foreground">
                NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
              </span>{" "}
              في ملف <span className="font-latin font-medium text-foreground">.env.local</span>{" "}
              (أو متغيرات البيئة في Vercel) ثم أعد تشغيل التطبيق.
            </span>
          </li>
        </ol>

        <p className="mt-6 text-xs text-muted-foreground">
          بعد الربط ستعمل الحسابات والدروس والاختبارات والبطاقات بالكامل عبر قاعدة
          بياناتك الخاصة مع سياسات أمان RLS.
        </p>
      </div>
    </div>
  );
}
