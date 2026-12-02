import { Suspense } from "react";
import Link from "next/link";
import { AlertCircle } from "lucide-react";
import { getAppMode } from "@/lib/config";
import { AuthShell } from "@/components/shared/auth-shell";
import { SetupRequired } from "@/components/shared/setup-required";
import { SupabaseLoginForm } from "@/components/auth/supabase-login-form";
import { DemoLoginForm } from "@/components/auth/demo-login-form";
import { Alert, AlertDescription } from "@/components/ui/alert";

export const metadata = {
  title: "تسجيل الدخول",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const mode = getAppMode();
  const { error } = await searchParams;

  if (mode === "setup") {
    return <SetupRequired context="auth" />;
  }

  const callbackError =
    error === "auth_callback_failed"
      ? "انتهت صلاحية رابط التأكيد أو حدث خطأ — سجّل الدخول من جديد أو أعد طلب الرابط."
      : null;

  return (
    <AuthShell
      title="أهلًا بعودتك 👋"
      subtitle="سجّل دخولك لمتابعة مذاكرتك من حيث توقفت."
      footer={
        <>
          ليس لديك حساب؟{" "}
          <Link href="/signup" className="font-semibold text-primary hover:underline">
            أنشئ حسابًا مجانًا
          </Link>
        </>
      }
    >
      {callbackError && (
        <Alert variant="destructive" className="mb-4">
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          <AlertDescription>{callbackError}</AlertDescription>
        </Alert>
      )}
      <Suspense fallback={null}>
        {mode === "supabase" ? <SupabaseLoginForm /> : <DemoLoginForm />}
      </Suspense>
    </AuthShell>
  );
}
