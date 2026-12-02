import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session/current-user";
import { getData } from "@/lib/data";
import { getAppMode } from "@/lib/config";
import { SetupRequired } from "@/components/shared/setup-required";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export const metadata = {
  title: "لوحة الطالب",
};

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const mode = getAppMode();

  if (mode === "setup") {
    return <SetupRequired />;
  }

  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/dashboard");
  }

  const data = getData();
  if (!data) {
    return <SetupRequired context="data" />;
  }

  // بيانات الشل (اسم + بريد) — بدون أي بيانات حساسة
  let displayName = "طالب فهّمني";
  let isAdmin = false;
  try {
    const profile = await data.getProfile(user.id);
    if (profile?.displayName) displayName = profile.displayName;
    isAdmin = profile?.isAdmin ?? false;
  } catch {
    // الملف الشخصي غير موجود بعد — سيُنشأ في الترحيب
  }

  return (
    <DashboardShell displayName={displayName} email={user.email} isAdmin={isAdmin}>
      {children}
    </DashboardShell>
  );
}
