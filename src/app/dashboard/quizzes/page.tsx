import Link from "next/link";
import { redirect } from "next/navigation";
import { ListChecks, ChevronLeft, Percent } from "lucide-react";
import { getCurrentUser } from "@/lib/session/current-user";
import { getData } from "@/lib/data";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/shared/empty-state";
import { formatArabicDate } from "@/lib/utils/format";

export const metadata = {
  title: "اختباراتي",
};

const DIFFICULTY_LABELS: Record<string, string> = {
  easy: "سهل",
  medium: "متوسط",
  hard: "متقدم",
};

export default async function QuizzesPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/quizzes");
  const data = getData();
  if (!data) redirect("/login");

  const [quizzes, attempts] = await Promise.all([
    data.listQuizzes(user.id),
    data.listRecentAttempts(user.id, 100),
  ]);

  // آخر محاولة لكل اختبار
  const lastAttemptByQuiz = new Map<string, (typeof attempts)[number]>();
  for (const attempt of [...attempts].reverse()) {
    if (!lastAttemptByQuiz.has(attempt.quizId)) {
      lastAttemptByQuiz.set(attempt.quizId, attempt);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-foreground md:text-2xl">اختباراتي</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {quizzes.length > 0
            ? `${quizzes.length.toLocaleString("ar-EG")} اختبار جاهز — مولّد من دروسك`
            : "كل اختباراتك المولّدة من دروسك في مكان واحد"}
        </p>
      </div>

      {quizzes.length === 0 ? (
        <EmptyState
          icon={ListChecks}
          title="لا اختبارات بعد"
          description="افتح أي درس من دروسك واضغط «أنشئ اختبارًا» — ستجده هنا جاهزًا للحل."
          actionLabel="اذهب لدروسي"
          actionHref="/dashboard/lessons"
        />
      ) : (
        <div className="grid gap-3 sm:gap-4">
          {quizzes.map((quiz) => {
            const lastAttempt = lastAttemptByQuiz.get(quiz.id);
            const pct = lastAttempt
              ? Math.round((lastAttempt.score / Math.max(1, lastAttempt.totalQuestions)) * 100)
              : null;
            return (
              <Card key={quiz.id} className="card-hover">
                <CardContent className="p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-foreground">{quiz.title}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {quiz.difficulty && (
                        <Badge variant="secondary">{DIFFICULTY_LABELS[quiz.difficulty] ?? quiz.difficulty}</Badge>
                      )}
                      <Badge variant="outline" className="tabular">{quiz.questionCount} أسئلة</Badge>
                    </div>
                  </div>
                  <p className="mt-1.5 text-xs text-muted-foreground">
                    {quiz.lessonTitle ? `من درس: ${quiz.lessonTitle}` : "اختبار مستقل"} ·{" "}
                    أُنشئ {formatArabicDate(quiz.createdAt)}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                    {lastAttempt ? (
                      <Link
                        href={`/dashboard/quizzes/${quiz.id}/result/${lastAttempt.id}`}
                        className="inline-flex items-center gap-2 rounded-lg bg-secondary px-3 py-1.5 text-xs font-medium"
                      >
                        <Percent className="h-3.5 w-3.5 text-brand-teal" aria-hidden="true" />
                        <span className="tabular">
                          آخر نتيجة: {lastAttempt.score}/{lastAttempt.totalQuestions} ({pct}%)
                        </span>
                        <span className="text-muted-foreground">
                          — {formatArabicDate(lastAttempt.completedAt)}
                        </span>
                      </Link>
                    ) : (
                      <span className="text-xs text-muted-foreground">لم تحله بعد</span>
                    )}
                    <Button asChild size="sm">
                      <Link href={`/dashboard/quizzes/${quiz.id}`}>
                        {lastAttempt ? "حل مرة أخرى" : "ابدأ الاختبار"}
                        <ChevronLeft className="ms-1 h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
