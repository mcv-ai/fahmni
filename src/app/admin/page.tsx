import { redirect } from "next/navigation";
import { ShieldCheck, Users, BookOpenText, ListChecks, ClipboardCheck } from "lucide-react";
import { getCurrentUser } from "@/lib/session/current-user";
import { getData } from "@/lib/data";
import { Card, CardContent } from "@/components/ui/card";
import { Logo } from "@/components/shared/brand";

export const metadata = {
  title: "لوحة الإدارة",
};

/**
 * لوحة إدارة مصغرة — محمية على السيرفر.
 * الدور is_admin يُعيَّن يدويًا من قاعدة البيانات بواسطة المالك فقط،
 * ولا يمكن للمستخدم ترقية نفسه من الواجهة أو الـ API.
 */
export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin");
  const data = getData();
  if (!data) redirect("/login");

  const profile = await data.getProfile(user.id);
  if (!profile?.isAdmin) {
    // ليس مسؤولًا — لا نكشف وجود الصفحة
    redirect("/dashboard");
  }

  const stats = await data.getAdminStats();

  const items = [
    { icon: Users, label: "إجمالي المستخدمين", value: stats.userCount },
    { icon: BookOpenText, label: "إجمالي الدروس", value: stats.lessonCount },
    { icon: ListChecks, label: "إجمالي الاختبارات", value: stats.quizCount },
    { icon: ClipboardCheck, label: "إجمالي المحاولات", value: stats.attemptCount },
  ] as const;

  return (
    <div className="min-h-screen bg-background px-4 py-10">
      <div className="mx-auto max-w-3xl space-y-8">
        <div className="flex items-center justify-between">
          <Logo href="/dashboard" />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            لوحة الإدارة
          </span>
        </div>

        <div>
          <h1 className="text-xl font-bold text-foreground">نظرة عامة</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            أرقام إجمالية فقط — بدون أي بيانات شخصية للمستخدمين.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          {items.map((item) => (
            <Card key={item.label}>
              <CardContent className="flex items-center gap-4 p-5">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary text-primary">
                  <item.icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">{item.label}</p>
                  <p className="tabular text-xl font-bold text-foreground">
                    {item.value.toLocaleString("ar-EG")}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card>
          <CardContent className="p-5 text-xs leading-relaxed text-muted-foreground">
            <p className="font-semibold text-foreground">كيف يعمل وضع المسؤول؟</p>
            <p className="mt-1.5">
              يُضاف الدور بتعديل عمود <span className="font-latin">is_admin</span> في
              جدول <span className="font-latin">profiles</span> يدويًا من محرر SQL في
              Supabase (أو قاعدة المعاينة) — لا يوجد أي مسار من الواجهة يمنح هذا الدور،
              وسياسة قاعدة البيانات تمنع المستخدم من ترقية نفسه.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
