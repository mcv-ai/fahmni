"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight, ChevronLeft, Loader2, Flag, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import type { Quiz, SafeQuizQuestion } from "@/types/domain";

const DIFFICULTY_LABELS: Record<string, string> = {
  easy: "سهل",
  medium: "متوسط",
  hard: "متقدم",
};

/** لاعب الاختبار — سؤال واحد في الشاشة، بدون أي إجابات صحيحة قبل التسليم */
export function QuizPlayer({
  quiz,
  questions,
}: {
  quiz: Quiz;
  questions: SafeQuizQuestion[];
}) {
  const router = useRouter();
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const total = questions.length;
  const answeredCount = Object.keys(answers).length;
  const question = questions[current];
  const isLast = current === total - 1;

  const allAnswered = answeredCount === total;

  async function submit() {
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/quiz/${quiz.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const json = (await res.json()) as {
        attemptId?: string;
        message?: string;
      };
      if (!res.ok || !json.attemptId) {
        setError(json.message ?? "تعذّر تسليم الاختبار — أعد المحاولة");
        return;
      }
      router.push(`/dashboard/quizzes/${quiz.id}/result/${json.attemptId}`);
    } catch {
      setError("تعذّر الاتصال — تحقق من شبكتك");
    } finally {
      setSubmitting(false);
    }
  }

  const progress = useMemo(
    () => (total > 0 ? (answeredCount / total) * 100 : 0),
    [answeredCount, total],
  );

  return (
    <div className="space-y-5">
      {/* الترويسة والتقدم */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h1 className="text-lg font-bold text-foreground md:text-xl">{quiz.title}</h1>
          {quiz.difficulty && (
            <Badge variant="secondary">{DIFFICULTY_LABELS[quiz.difficulty] ?? quiz.difficulty}</Badge>
          )}
        </div>
        <div className="flex items-center gap-3">
          <Progress value={progress} className="h-2 flex-1" aria-label={`أجبت ${answeredCount} من ${total}`} />
          <span className="tabular shrink-0 text-xs font-medium text-muted-foreground">
            {answeredCount}/{total}
          </span>
        </div>
      </div>

      {/* السؤال */}
      <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
        <div className="mb-1 flex items-center justify-between text-xs text-muted-foreground">
          <span className="tabular font-medium">السؤال {current + 1} من {total}</span>
          <span>اختَر إجابة واحدة</span>
        </div>
        <h2 className="mb-5 text-base font-semibold leading-relaxed text-foreground" dir="auto">
          {question.questionText}
        </h2>
        <div className="space-y-2.5" role="radiogroup" aria-label={`خيارات السؤال ${current + 1}`}>
          {question.choices.map((choice, idx) => {
            const selected = answers[question.id] === idx;
            return (
              <button
                key={idx}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setAnswers((a) => ({ ...a, [question.id]: idx }))}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl border px-4 py-3.5 text-start text-sm leading-relaxed transition-colors",
                  selected
                    ? "border-primary bg-accent text-foreground font-medium"
                    : "border-border bg-background text-foreground/85 hover:border-primary/40 hover:bg-secondary/50",
                )}
              >
                <span
                  className={cn(
                    "tabular flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold",
                    selected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-muted-foreground/40 text-muted-foreground",
                  )}
                  aria-hidden="true"
                >
                  {["أ", "ب", "ج", "د"][idx] ?? idx + 1}
                </span>
                {choice}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <p className="rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
          {error}
        </p>
      )}

      {/* التنقل */}
      <div className="flex items-center justify-between gap-3">
        <Button
          variant="outline"
          size="lg"
          disabled={current === 0 || submitting}
          onClick={() => setCurrent((c) => Math.max(0, c - 1))}
        >
          <ChevronRight className="me-1 h-4 w-4" aria-hidden="true" />
          السابق
        </Button>

        <div className="flex items-center gap-1.5">
          {questions.map((q, i) => {
            const answered = answers[q.id] !== undefined;
            return (
              <button
                key={q.id}
                type="button"
                aria-label={`اذهب للسؤال ${i + 1}${answered ? " (مُجاب)" : ""}`}
                onClick={() => setCurrent(i)}
                className={cn(
                  "tabular h-7 w-7 rounded-full border text-[11px] font-bold transition-colors",
                  i === current
                    ? "border-primary bg-primary text-primary-foreground"
                    : answered
                      ? "border-brand-teal/50 bg-success/15 text-foreground"
                      : "border-border bg-card text-muted-foreground",
                )}
              >
                {i + 1}
              </button>
            );
          })}
        </div>

        {isLast ? (
          <Button size="lg" onClick={() => setConfirmOpen(true)} disabled={submitting}>
            {submitting ? (
              <Loader2 className="me-1.5 h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Flag className="me-1.5 h-4 w-4" aria-hidden="true" />
            )}
            تسليم الاختبار
          </Button>
        ) : (
          <Button
            size="lg"
            disabled={submitting}
            onClick={() => setCurrent((c) => Math.min(total - 1, c + 1))}
          >
            التالي
            <ChevronLeft className="ms-1 h-4 w-4" aria-hidden="true" />
          </Button>
        )}
      </div>

      {/* تأكيد التسليم */}
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>تسليم الاختبار الآن؟</AlertDialogTitle>
            <AlertDialogDescription>
              {allAnswered ? (
                <>أجبت عن كل الأسئلة ({total}/{total}). بعد التسليم سترى نتيجتك والإجابات الصحيحة مع التفسير، ولا يمكن إعادة المحاولة نفسها.</>
              ) : (
                <>لديك {total - answeredCount} أسئلة بدون إجابة. الأسئلة غير المجابة ستُحسب خطأ — أكملها أولًا أو سلّم كما هي.</>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row-reverse gap-2 sm:justify-start">
            <AlertDialogAction onClick={submit} disabled={submitting}>
              {submitting && <Loader2 className="me-2 h-4 w-4 animate-spin" aria-hidden="true" />}
              {allAnswered ? "نعم، سلّم الاختبار" : "سلّم مع الأسئلة الفارغة"}
            </AlertDialogAction>
            <AlertDialogCancel disabled={submitting}>
              {allAnswered ? "إلغاء" : "أكمِل الأسئلة أولًا"}
            </AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-muted-foreground">
        <CheckCircle2 className="h-3.5 w-3.5 text-brand-teal" aria-hidden="true" />
        الإجابات الصحيحة محفوظة على السيرفر — التصحيح يتم بعد التسليم مباشرة.
      </p>
    </div>
  );
}
