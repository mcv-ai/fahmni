import Link from "next/link";
import { Lock } from "lucide-react";
import { getAppMode } from "@/lib/config";
import { AuthShell } from "@/components/shared/auth-shell";
import { SetupRequired } from "@/components/shared/setup-required";
import { SupabaseForgotPasswordForm } from "@/components/auth/supabase-forgot-form";

export const metadata = {
  title: "نسيت كلمة المرور",
};

export default function ForgotPasswordPage() {
  const mode = getAppMode();

  if (mode !== "supabase") {
    return (
      <AuthShell
        title="نسيت كلمة المرور"
        subtitle="هذه الخدمة تعمل عبر نظام الحسابات الحقيقي (Supabase)."
      >
        <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed border-border bg-muted/40 p-6 text-center">
          <Lock className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
          <p className="text-sm leading-relaxed text-muted-foreground">
            {mode === "demo"
              ? "في وضع المعاينة التجريبي لا يوجد بريد فعلي لإرسال رابط الاستعادة. عند ربط Supabase تعمل هذه الصفحة بالكامل مع رسائل البريد."
              : "اربط Supabase أولًا ثم عد لهذه الصفحة — الخطوات في SUPABASE_SETUP.md."}
          </p>
          <Link href="/login" className="text-sm font-semibold text-primary hover:underline">
            الرجوع لتسجيل الدخول
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="نسيت كلمة المرور؟"
      subtitle="أدخل بريدك وسنرسل لك رابطًا لإعادة التعيين."
      footer={
        <Link href="/login" className="font-semibold text-primary hover:underline">
          الرجوع لتسجيل الدخول
        </Link>
      }
    >
      <SupabaseForgotPasswordForm />
    </AuthShell>
  );
}
