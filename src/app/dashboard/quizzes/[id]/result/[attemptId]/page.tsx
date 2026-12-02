import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  CheckCircle2,
  XCircle,
  Trophy,
  ChevronLeft,
  RotateCcw,
  Lightbulb,
  Quote,
} from "lucide-react";
import { getCurrentUser } from "@/lib/session/current-user";
import { getData } from "@/lib/data";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { formatArabicDateTime } from "@/lib/utils/format";
import type { AttemptResultQuestion } from "@/types/domain";

export const metadata = {
  title: "نتيجة الاختبار",
};

function QuestionReview({ q, index }: { q: AttemptResultQuestion; index: number }) {
  return (
    <Card className={cn("border", q.isCorrect ? "border-brand-teal/40" : "border-destructive/40")}>
      <CardContent className="p-4 sm:p-5">
        <div className="mb-3 flex items-start justify-between gap-3">
          <h3 className="text-sm font-semibold leading-relaxed text-foreground" dir="auto">
            <span className="tabular me-1.5 text-muted-foreground">{index}.</span>
            {q.questionText}
          </h3>
          {q.isCorrect ? (
            <Badge className="shrink-0 gap-1 bg-brand-teal text-white">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              صحيحة
            </Badge>
          ) : (
            <Badge variant="destructive" className="shrink-0 gap-1">
              <XCircle className="h-3 w-3" aria-hidden="true" />
              خطأ
            </Badge>
          )}
        </div>
        <div className="space-y-2">
          {q.choices.map((choice, idx) => {
            const isCorrect = idx === q.correctAnswerIndex;
            const isSelected = idx === q.selectedAnswerIndex;
            return (
              <div
                key={idx}
                className={cn(
                  "flex items-center gap-3 rounded-lg border px-3.5 py-2.5 text-sm leading-relaxed",
                  isCorrect && "border-brand-teal/50 bg-success/10 font-medium text-foreground",
                  isSelected && !isCorrect && "border-destructive/50 bg-destructive/10 text-foreground",
                  !isCorrect && !isSelected && "border-border bg-background text-muted-foreground",
                )}
                dir="auto"
              >
                <span className="tabular flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-current/30 text-[10px] font-bold" aria-hidden="true">
                  {["أ", "ب", "ج", "د"][idx] ?? idx + 1}
                </span>
                <span className="flex-1">{choice}</span>
                {isCorrect && (
                  <span className="shrink-0 text-[10px] font-bold text-brand-teal">الإجابة الصحيحة</span>
                )}
                {isSelected && !isCorrect && (
                  <span className="shrink-0 text-[10px] font-bold text-destructive">اختيارك</span>
                )}
              </div>
            );
          })}
        </div>
        {q.explanation && (
          <div className="mt-3 flex items-start gap-2 rounded-lg bg-accent/60 p-3 text-xs leading-relaxed text-foreground/85">
            <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <span className="font-semibold">التفسير: </span>
              {q.explanation}
            </div>
          </div>
        )}
        {q.explanation && q.choices[q.correctAnswerIndex] && (
          <p className="mt-2 flex items-start gap-1.5 text-[11px] text-muted-foreground">
            <Quote className="mt-0.5 h-3 w-3 shrink-0" aria-hidden="true" />
            مقتطف من الدرس يشير إليه التفسير أعلاه.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

export default async function QuizResultPage({
  params,
}: {
  params: Promise<{ id: string; attemptId: string }>;
}) {
  const { id, attemptId } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/dashboard/quizzes/${id}/result/${attemptId}`);
  const data = getData();
  if (!data) redirect("/login");

  // التحقق من أن المحاولة تخص هذا الاختبار وهذا المستخدم
  const [quizMeta, result] = await Promise.all([
    data.getQuizMeta(user.id, id),
    data.getAttemptResult(user.id, attemptId),
  ]);
  if (!quizMeta || !result || result.attempt.quizId !== id) notFound();

  const { attempt, questions } = result;
  const pct = Math.round((attempt.score / Math.max(1, attempt.totalQuestions)) * 100);
  const wrongQuestions = questions.filter((q) => !q.isCorrect);
  const correctQuestions = questions.filter((q) => q.isCorrect);
  const message =
    pct >= 90
      ? "ممتاز! مستوى عالي جدًا — ثبّت المعلومة بمراجعة البطاقات."
      : pct >= 70
        ? "شغل جميل! راجع الأخطاء القليلة وهتكون جاهز تمامًا."
        : pct >= 50
          ? "بداية كويسة — راجع أخطاءك بالتفسير ثم أعد المحاولة."
          : "محتاج مراجعة الدرس تاني — اقرأ الشرح المحفوظ ثم جرب من جديد.";

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* ملخص النتيجة */}
      <Card>
        <CardContent className="p-6 text-center sm:p-8">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <Trophy className="h-8 w-8" aria-hidden="true" />
          </div>
          <h1 className="text-xl font-bold text-foreground">{quizMeta.title}</h1>
          <p className="mt-1 text-xs text-muted-foreground">
            {formatArabicDateTime(attempt.completedAt)}
          </p>
          <div className="mt-5 flex items-center justify-center gap-2">
            <span className="tabular text-4xl font-bold text-primary">{pct}%</span>
            <span className="tabular text-lg font-semibold text-muted-foreground">
              ({attempt.score}/{attempt.totalQuestions})
            </span>
          </div>
          <Progress value={pct} className="mt-4 h-2" aria-label={`النتيجة ${pct} بالمئة`} />
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{message}</p>
        </CardContent>
      </Card>

      {/* أزرار */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button asChild variant="outline" size="lg" className="flex-1">
          <Link href={`/dashboard/quizzes/${id}`}>
            <RotateCcw className="me-1.5 h-4 w-4" aria-hidden="true" />
            حل الاختبار مرة أخرى
          </Link>
        </Button>
        <Button asChild size="lg" className="flex-1">
          <Link href="/dashboard/lessons">
            راجع الدرس
            <ChevronLeft className="ms-1 h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
      </div>

      {/* مراجعة الأخطاء */}
      {wrongQuestions.length > 0 && (
        <section aria-labelledby="wrong-section">
          <h2 id="wrong-section" className="mb-3 text-base font-bold text-destructive">
            راجع أخطاءك ({wrongQuestions.length})
          </h2>
          <div className="space-y-4">
            {wrongQuestions.map((q) => (
              <QuestionReview
                key={q.questionId}
                q={q}
                index={questions.indexOf(q) + 1}
              />
            ))}
          </div>
        </section>
      )}

      {/* الأسئلة الصحيحة */}
      {correctQuestions.length > 0 && (
        <section aria-labelledby="correct-section">
          <h2 id="correct-section" className="mb-3 text-base font-bold text-brand-teal">
            أجبتها صح ({correctQuestions.length})
          </h2>
          <div className="space-y-4">
            {correctQuestions.map((q) => (
              <QuestionReview
                key={q.questionId}
                q={q}
                index={questions.indexOf(q) + 1}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
