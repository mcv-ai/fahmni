import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Pencil, BookOpenText, Layers, ListChecks, CalendarDays, RefreshCcw } from "lucide-react";
import { getCurrentUser } from "@/lib/session/current-user";
import { getData } from "@/lib/data";
import { activeProviderName, activeModelId } from "@/lib/ai/provider";
import { AI_LIMITS, isDemoMode } from "@/lib/config";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { StudyPanel } from "@/components/ai/study-panel";
import { DeleteLessonButton } from "@/components/lessons/delete-lesson-button";
import { formatArabicDate, countWords, readingMinutes } from "@/lib/utils/format";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) return { title: "درس" };
  const data = getData();
  if (!data) return { title: "درس" };
  const lesson = await data.getLesson(user.id, id);
  return { title: lesson?.title ?? "درس غير موجود" };
}

export default async function LessonDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/dashboard/lessons/${id}`);
  const data = getData();
  if (!data) redirect("/login");

  const lesson = await data.getLesson(user.id, id);
  if (!lesson) notFound();

  const [savedOutputs, flashcards, allQuizzes, stats] = await Promise.all([
    data.listStudyOutputs(user.id, lesson.id),
    data.listFlashcards(user.id, lesson.id),
    data.listQuizzes(user.id),
    data.getDashboardStats(user.id),
  ]);
  const lessonQuizzes = allQuizzes.filter((q) => q.lessonId === lesson.id);

  const aiReady = activeProviderName() !== null;
  const aiHint = isDemoMode()
    ? "يعمل حاليًا عبر مزوّد المعاينة الداخلي."
    : undefined;

  return (
    <div className="space-y-6">
      {/* ترويسة الدرس */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
          <div className="min-w-0">
            <h1 className="text-xl font-bold leading-relaxed text-foreground md:text-2xl">
              {lesson.title}
            </h1>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {lesson.subject && <Badge variant="secondary">{lesson.subject}</Badge>}
              {lesson.gradeLevel && <Badge variant="outline">{lesson.gradeLevel}</Badge>}
              <Badge variant="outline" className="gap-1 text-muted-foreground">
                <BookOpenText className="h-3 w-3" aria-hidden="true" />
                <span className="tabular">{countWords(lesson.content)} كلمة</span>
              </Badge>
              <Badge variant="outline" className="gap-1 text-muted-foreground">
                <CalendarDays className="h-3 w-3" aria-hidden="true" />
                أُضيف {formatArabicDate(lesson.createdAt)}
              </Badge>
              {lesson.updatedAt !== lesson.createdAt && (
                <Badge variant="outline" className="gap-1 text-muted-foreground">
                  <RefreshCcw className="h-3 w-3" aria-hidden="true" />
                  عُدّل {formatArabicDate(lesson.updatedAt)}
                </Badge>
              )}
              <Badge variant="outline" className="text-muted-foreground">
                ~{readingMinutes(lesson.content)} دقيقة قراءة
              </Badge>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <DeleteLessonButton lessonId={lesson.id} lessonTitle={lesson.title} />
            <Link
              href={`/dashboard/lessons/${lesson.id}/edit`}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-secondary"
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
              تعديل
            </Link>
          </div>
        </div>
      </div>

      {/* أدوات المذاكرة بالذكاء الاصطناعي */}
      <Card>
        <CardContent className="p-4 sm:p-6">
          <StudyPanel
            lessonId={lesson.id}
            aiReady={aiReady}
            aiHint={aiHint}
            initialUsageToday={stats.aiUsageToday}
            dailyLimit={stats.aiDailyLimit}
            savedOutputs={savedOutputs}
          />
        </CardContent>
      </Card>

      {/* محتوى الدرس */}
      <Card>
        <CardContent className="p-4 sm:p-6">
          <h2 className="mb-4 text-sm font-semibold text-muted-foreground">نص الدرس (مصدر كل المخرجات)</h2>
          <div className="prose-lesson max-h-96 overflow-y-auto custom-scrollbar whitespace-pre-line rounded-xl bg-muted/40 p-4 text-sm text-foreground/85" dir="auto">
            {lesson.content}
          </div>
        </CardContent>
      </Card>

      {/* ما يتعلق بهذا الدرس */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Link href={`/dashboard/flashcards/${lesson.id}`} className="block">
          <Card className="card-hover h-full">
            <CardContent className="flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <Layers className="h-8 w-8 shrink-0 text-primary" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-foreground">بطاقات المذاكرة</p>
                  <p className="tabular text-xs text-muted-foreground">
                    {flashcards.length > 0 ? `${flashcards.length} بطاقة جاهزة` : "لا بطاقات بعد — ولّدها من تبويب «بطاقات»"}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </Link>
        <div>
          <Card className="h-full">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <ListChecks className="h-8 w-8 shrink-0 text-primary" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-foreground">اختبارات هذا الدرس</p>
                  <p className="text-xs text-muted-foreground">
                    {lessonQuizzes.length > 0 ? `${lessonQuizzes.length} اختبارات جاهزة` : "لا اختبارات بعد — ولّدها من تبويب «اختبار»"}
                  </p>
                </div>
              </div>
              {lessonQuizzes.length > 0 && (
                <div className="mt-3 space-y-2">
                  {lessonQuizzes.slice(0, 3).map((q) => (
                    <Link
                      key={q.id}
                      href={`/dashboard/quizzes/${q.id}`}
                      className="flex items-center justify-between rounded-lg border border-border px-3 py-2 text-xs transition-colors hover:border-primary/40"
                    >
                      <span className="truncate font-medium text-foreground">{q.title}</span>
                      <span className="tabular shrink-0 text-muted-foreground">{q.questionCount} سؤال</span>
                    </Link>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {aiReady && (
        <p className="text-center text-[11px] text-muted-foreground">
          مخرجات الذكاء الاصطناعي على هذا الدرس تُولَّد بواسطة{" "}
          <span className="font-latin">{activeModelId()}</span> من السيرفر مباشرة.
        </p>
      )}
    </div>
  );
}
