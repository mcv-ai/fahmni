"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, KeyRound, Save, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { createClient } from "@/lib/supabase/client";
import { arabicAuthError } from "@/lib/utils/auth-errors";
import { saveProfileAction } from "@/lib/actions/profile";
import { EDUCATION_STAGES, GRADE_LEVELS, SUBJECTS } from "@/lib/config";
import type { Profile } from "@/types/domain";

/** نموذج الملف الشخصي + تغيير كلمة المرور (وضع Supabase) */
export function ProfileForm({
  profile,
  email,
  canChangePassword,
}: {
  profile: Profile | null;
  email: string;
  canChangePassword: boolean;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [displayName, setDisplayName] = useState(profile?.displayName ?? "");
  const [stage, setStage] = useState(profile?.educationStage ?? "");
  const [grade, setGrade] = useState(profile?.gradeLevel ?? "");
  const [favorites, setFavorites] = useState<string[]>(profile?.favoriteSubjects ?? []);
  const [saving, setSaving] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  function toggleFavorite(subject: string) {
    setFavorites((prev) =>
      prev.includes(subject)
        ? prev.filter((s) => s !== subject)
        : prev.length >= 5
          ? prev
          : [...prev, subject],
    );
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const result = await saveProfileAction({
        displayName: displayName.trim(),
        educationStage: stage,
        gradeLevel: grade,
        favoriteSubjects: favorites,
      });
      if (!result.ok) {
        toast({ title: "تعذّر الحفظ", description: result.message, variant: "destructive" });
        return;
      }
      toast({ title: "تم حفظ بياناتك ✓" });
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword.length < 6) {
      toast({ title: "كلمة المرور قصيرة", description: "6 أحرف على الأقل", variant: "destructive" });
      return;
    }
    if (newPassword !== confirmPassword) {
      toast({ title: "غير متطابقتين", description: "تأكيد كلمة المرور لا يطابق", variant: "destructive" });
      return;
    }
    setChangingPassword(true);
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        toast({ title: "تعذّر التغيير", description: arabicAuthError(error.message), variant: "destructive" });
        return;
      }
      setNewPassword("");
      setConfirmPassword("");
      toast({ title: "تم تغيير كلمة المرور ✓" });
    } catch {
      toast({ title: "تعذّر الاتصال", variant: "destructive" });
    } finally {
      setChangingPassword(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* بيانات الملف */}
      <form onSubmit={handleSaveProfile} className="space-y-5" noValidate>
        <div className="space-y-2">
          <Label htmlFor="displayName">الاسم الظاهر</Label>
          <Input
            id="displayName"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            maxLength={60}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="stage">المرحلة الدراسية</Label>
            <Select value={stage} onValueChange={setStage}>
              <SelectTrigger id="stage">
                <SelectValue placeholder="اختر المرحلة" />
              </SelectTrigger>
              <SelectContent>
                {EDUCATION_STAGES.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    {s.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="grade">الصف الدراسي</Label>
            <Select value={grade} onValueChange={setGrade}>
              <SelectTrigger id="grade">
                <SelectValue placeholder="اختر الصف" />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                {GRADE_LEVELS.map((g) => (
                  <SelectItem key={g} value={g}>
                    {g}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className="space-y-2">
          <Label>المواد المفضلة (اختياري — حتى 5)</Label>
          <div className="flex flex-wrap gap-2">
            {SUBJECTS.filter((s) => s !== "أخرى").map((subject) => {
              const active = favorites.includes(subject);
              return (
                <button
                  key={subject}
                  type="button"
                  onClick={() => toggleFavorite(subject)}
                  aria-pressed={active}
                  className={
                    active
                      ? "rounded-full border border-primary bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground"
                      : "rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
                  }
                >
                  {subject}
                </button>
              );
            })}
          </div>
        </div>
        <Button type="submit" disabled={saving} className="gap-1.5">
          {saving ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="h-4 w-4" aria-hidden="true" />
          )}
          {saving ? "جاري الحفظ…" : "حفظ التعديلات"}
        </Button>
      </form>

      {/* تغيير كلمة المرور */}
      <div className="rounded-2xl border border-border bg-card p-5">
        <h2 className="mb-1 flex items-center gap-2 text-sm font-semibold text-foreground">
          <KeyRound className="h-4 w-4 text-primary" aria-hidden="true" />
          تغيير كلمة المرور
        </h2>
        {canChangePassword ? (
          <form onSubmit={handleChangePassword} className="mt-4 space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="newPassword">كلمة المرور الجديدة</Label>
                <Input
                  id="newPassword"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  autoComplete="new-password"
                  minLength={6}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="confirmNewPassword">تأكيد كلمة المرور</Label>
                <Input
                  id="confirmNewPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                />
              </div>
            </div>
            <Button type="submit" variant="outline" disabled={changingPassword} className="gap-1.5">
              {changingPassword && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {changingPassword ? "جاري التغيير…" : "تغيير كلمة المرور"}
            </Button>
          </form>
        ) : (
          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            تغيير كلمة المرور يعمل عبر نظام الحسابات الحقيقي (Supabase) — غير متاح في
            وضع المعاينة. عند ربط Supabase استخدم «نسيت كلمة المرور» أو هذه الصفحة.
          </p>
        )}
      </div>
    </div>
  );
}
