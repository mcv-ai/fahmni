"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  createLessonAction,
  updateLessonAction,
} from "@/lib/actions/lessons";
import { GRADE_LEVELS, SUBJECTS, AI_LIMITS } from "@/lib/config";
import { countWords } from "@/lib/utils/format";
import type { Lesson } from "@/types/domain";

interface LessonFormProps {
  lesson?: Lesson;
  mode: "create" | "edit";
}

/** نموذج إضافة/تعديل درس — مع عداد كلمات وتحقق من طول المحتوى */
export function LessonForm({ lesson, mode }: LessonFormProps) {
  const router = useRouter();
  const [title, setTitle] = useState(lesson?.title ?? "");
  const [subject, setSubject] = useState(lesson?.subject ?? "");
  const [grade, setGrade] = useState(lesson?.gradeLevel ?? "");
  const [content, setContent] = useState(lesson?.content ?? "");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const words = useMemo(() => countWords(content), [content]);
  const chars = content.length;
  const overLimit = chars > AI_LIMITS.maxInputChars;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (title.trim().length < 3) {
      setError("اكتب عنوانًا واضحًا للدرس (3 أحرف على الأقل)");
      return;
    }
    if (content.trim().length < 100) {
      setError("المحتوى قصير جدًا — الصق نص الدرس كاملًا (100 حرف على الأقل) حتى تستفيد من أدوات المذاكرة");
      return;
    }
    if (overLimit) {
      setError(`المحتوى يتجاوز الحد المسموح (${AI_LIMITS.maxInputChars.toLocaleString("ar-EG")} حرف) — قسّمه إلى درسين`);
      return;
    }
    setLoading(true);
    try {
      const payload = {
        title: title.trim(),
        subject: subject || null,
        gradeLevel: grade || null,
        content,
      };
      const result =
        mode === "create"
          ? await createLessonAction(payload)
          : await updateLessonAction(lesson!.id, payload);
      if (!result.ok) {
        setError(result.message ?? "تعذّر الحفظ");
        return;
      }
      router.push(`/dashboard/lessons/${result.lessonId}`);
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
        <Label htmlFor="title">عنوان الدرس</Label>
        <Input
          id="title"
          placeholder="مثال: الفتوحات الإسلامية لمصر — العصر الأموي"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={200}
          required
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="subject">المادة</Label>
          <Select value={subject} onValueChange={setSubject}>
            <SelectTrigger id="subject">
              <SelectValue placeholder="اختر المادة" />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              {SUBJECTS.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="grade">الصف الدراسي (اختياري)</Label>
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
        <div className="flex items-center justify-between">
          <Label htmlFor="content">محتوى الدرس</Label>
          <span className="tabular text-xs text-muted-foreground">
            {words} كلمة · {chars.toLocaleString("ar-EG")} حرف
          </span>
        </div>
        <Textarea
          id="content"
          placeholder="الصق هنا نص الدرس من مذكرتك أو كتابك — كلما كان النص كاملًا كان الشرح والاختبار أدق."
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="min-h-64 text-base leading-loose sm:min-h-80"
          dir="auto"
          required
        />
        <p className={`text-xs ${overLimit ? "font-medium text-destructive" : "text-muted-foreground"}`}>
          {overLimit
            ? `تجاوزت الحد (${AI_LIMITS.maxInputChars.toLocaleString("ar-EG")} حرف) — قسّم الدرس إلى جزأين`
            : "في هذه النسخة الإدخال اليدوي/اللصق هو الأساس. رفع ملفات PDF ميزة قادمة موثقة في الخطة."}
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button type="submit" size="lg" disabled={loading || overLimit} className="w-full sm:w-auto">
          {loading ? (
            <Loader2 className="me-2 h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Save className="me-2 h-4 w-4" aria-hidden="true" />
          )}
          {loading ? "جاري الحفظ…" : mode === "create" ? "حفظ الدرس" : "حفظ التعديلات"}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="lg"
          disabled={loading}
          onClick={() => router.back()}
          className="w-full sm:w-auto"
        >
          إلغاء
        </Button>
      </div>
    </form>
  );
}
