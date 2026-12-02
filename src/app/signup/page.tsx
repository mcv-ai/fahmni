import Link from "next/link";
import { getAppMode } from "@/lib/config";
import { AuthShell } from "@/components/shared/auth-shell";
import { SetupRequired } from "@/components/shared/setup-required";
import { SupabaseSignupForm } from "@/components/auth/supabase-signup-form";
import { DemoSignupForm } from "@/components/auth/demo-signup-form";
import { DemoModeNote } from "@/components/auth/demo-mode-note";

export const metadata = {
  title: "إنشاء حساب",
};

export default function SignupPage() {
  const mode = getAppMode();

  if (mode === "setup") {
    return <SetupRequired context="auth" />;
  }

  return (
    <AuthShell
      title="أنشئ حسابك وابدأ الفهم"
      subtitle="مجاني — بدون بيانات شخصية أكثر من اللازم."
      footer={
        <>
          لديك حساب بالفعل؟{" "}
          <Link href="/login" className="font-semibold text-primary hover:underline">
            سجّل الدخول
          </Link>
        </>
      }
    >
      {mode === "demo" && <DemoModeNote />}
      {mode === "supabase" ? <SupabaseSignupForm /> : <DemoSignupForm />}
    </AuthShell>
  );
}
