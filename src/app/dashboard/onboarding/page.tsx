import { redirect } from "next/navigation";
import { GraduationCap } from "lucide-react";
import { getCurrentUser } from "@/lib/session/current-user";
import { getData } from "@/lib/data";
import { OnboardingForm } from "@/components/dashboard/onboarding-form";

export const metadata = {
  title: "أكمل ملفك",
};

export default async function OnboardingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/onboarding");
  const data = getData();
  if (!data) redirect("/dashboard");

  // إن كان الملف مكتملاً فلا داعي للترحيب مجددًا
  const profile = await data.getProfile(user.id);
  if (profile?.displayName) {
    redirect("/dashboard");
  }

  return (
    <div className="mx-auto max-w-lg">
      <div className="mb-6 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
          <GraduationCap className="h-7 w-7" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold text-foreground">أهلًا بك في فهّمني AI 👋</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          خطوة صغيرة أخيرة حتى نخصص تجربتك — وبعدها مباشرة أضف أول درس لك.
        </p>
      </div>
      <div className="rounded-2xl border border-border bg-card p-6 shadow-sm">
        <OnboardingForm />
      </div>
    </div>
  );
}
