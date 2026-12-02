"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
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
import { Badge } from "@/components/ui/badge";
import { saveProfileAction } from "@/lib/actions/profile";
import { EDUCATION_STAGES, GRADE_LEVELS, SUBJECTS } from "@/lib/config";

/** نموذج الترحيب — بيانات بسيطة بلا أي بيانات حساسة */
export function OnboardingForm() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [stage, setStage] = useState<string>("");
  const [grade, setGrade] = useState<string>("");
  const [favorites, setFavorites] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function toggleFavorite(subject: string) {
    setFavorites((prev) =>
      prev.includes(subject)
        ? prev.filter((s) => s !== subject)
        : prev.length >= 5
          ? prev
          : [...prev, subject],
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (displayName.trim().length < 2) {
      setError("اكتب اسمك الظاهر (حرفان على الأقل)");
      return;
    }
    if (!stage) {
      setError("اختر مرحلتك الدراسية");
      return;
    }
    if (!grade) {
      setError("اختر صفك الدراسي");
      return;
    }
    setLoading(true);
    try {
      const result = await saveProfileAction({
        displayName: displayName.trim(),
        educationStage: stage,
        gradeLevel: grade,
        favoriteSubjects: favorites,
      });
      if (!result.ok) {
        setError(result.message ?? "تعذّر الحفظ");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <div className="space-y-2">
        <Label htmlFor="displayName">الاسم الظاهر</Label>
        <Input
          id="displayName"
          placeholder="إزيك؟ بنحب نناديك بإيه؟"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          maxLength={60}
          autoFocus
        />
        <p className="text-xs text-muted-foreground">
          هذا الاسم يظهر في لوحتك فقط — لا نطلب اسمك الكامل.
        </p>
      </div>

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

      <div className="space-y-2">
        <Label>المواد المفضلة (اختياري)</Label>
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
        <p className="text-xs text-muted-foreground">اختر حتى 5 مواد تفضّلها.</p>
      </div>

      <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
        <Badge variant="secondary">🔒 لا نجمع رقم هاتف</Badge>
        <Badge variant="secondary">🔒 لا نجمع عنوانًا</Badge>
      </div>

      <Button type="submit" className="w-full" size="lg" disabled={loading}>
        {loading && <Loader2 className="me-2 h-4 w-4 animate-spin" aria-hidden="true" />}
        {loading ? "جاري الحفظ…" : "يلا نبدأ المذاكرة"}
      </Button>
    </form>
  );
}
