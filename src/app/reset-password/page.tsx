import Link from "next/link";
import { getAppMode } from "@/lib/config";
import { AuthShell } from "@/components/shared/auth-shell";
import { SetupRequired } from "@/components/shared/setup-required";
import { SupabaseResetPasswordForm } from "@/components/auth/supabase-reset-form";

export const metadata = {
  title: "إعادة تعيين كلمة المرور",
};

export default function ResetPasswordPage() {
  const mode = getAppMode();

  if (mode !== "supabase") {
    return (
      <AuthShell
        title="إعادة تعيين كلمة المرور"
        subtitle="هذه الصفحة تعمل بعد فتح رابط الاستعادة من بريدك."
      >
        <div className="rounded-xl border border-dashed border-border bg-muted/40 p-6 text-center text-sm leading-relaxed text-muted-foreground">
          متاحة بعد ربط Supabase وضبط إعدادات البريد — راجع{" "}
          <span className="font-latin text-xs">SUPABASE_SETUP.md</span>.
          <div className="mt-3">
            <Link href="/login" className="font-semibold text-primary hover:underline">
              الرجوع لتسجيل الدخول
            </Link>
          </div>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="كلمة مرور جديدة"
      subtitle="اختر كلمة مرور قوية وسهلة التذكر لك وحدك."
    >
      <SupabaseResetPasswordForm />
    </AuthShell>
  );
}
