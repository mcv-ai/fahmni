import { redirect } from "next/navigation";
import { UserCircle, ShieldCheck } from "lucide-react";
import { getCurrentUser } from "@/lib/session/current-user";
import { getData } from "@/lib/data";
import { getAppMode, isDemoMode } from "@/lib/config";
import { ProfileForm } from "@/components/dashboard/profile-form";
import { LogoutButton } from "@/components/layout/logout-button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata = {
  title: "ملفي الشخصي",
};

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/profile");
  const data = getData();
  if (!data) redirect("/login");

  const profile = await data.getProfile(user.id);
  const mode = getAppMode();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-foreground md:text-2xl">ملفي الشخصي</h1>
        <p className="mt-1 text-sm text-muted-foreground">بياناتك الدراسية وإعدادات حسابك.</p>
      </div>

      {/* معلومات الحساب */}
      <Card>
        <CardContent className="p-5">
          <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold text-foreground">
            <UserCircle className="h-4 w-4 text-primary" aria-hidden="true" />
            معلومات الحساب
          </h2>
          <dl className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">البريد الإلكتروني</dt>
              <dd className="font-latin truncate font-medium text-foreground" dir="ltr">
                {user.email}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">نوع الحساب</dt>
              <dd>
                {isDemoMode() ? (
                  <Badge variant="outline" className="border-brand-amber/50 text-foreground">
                    حساب معاينة تجريبي
                  </Badge>
                ) : (
                  <Badge variant="secondary">حساب طالب</Badge>
                )}
              </dd>
            </div>
            {profile?.isAdmin && (
              <div className="flex items-center justify-between gap-3">
                <dt className="text-muted-foreground">الدور</dt>
                <dd>
                  <Badge className="gap-1 bg-primary text-primary-foreground">
                    <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                    مسؤول
                  </Badge>
                </dd>
              </div>
            )}
            <div className="flex items-center justify-between gap-3">
              <dt className="text-muted-foreground">عضو منذ</dt>
              <dd className="font-medium text-foreground">
                {profile
                  ? new Date(profile.createdAt).toLocaleDateString("ar-EG", {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })
                  : "—"}
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>

      {/* تعديل البيانات + كلمة المرور */}
      <Card>
        <CardContent className="p-5 sm:p-6">
          <ProfileForm
            profile={profile}
            email={user.email}
            canChangePassword={mode === "supabase"}
          />
        </CardContent>
      </Card>

      {/* تسجيل الخروج */}
      <div className="flex justify-start">
        <div className="w-40">
          <LogoutButton variant="outline" />
        </div>
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        حذف الحساب نهائيًا (مع كل بياناتك) غير متاح في هذه النسخة — إن أردت ذلك تواصل
        معنا من صفحة التواصل وسيُنفذ يدويًا وبأمان.
      </p>
    </div>
  );
}
