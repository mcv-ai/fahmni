import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { BookOpenText, Plus, ChevronLeft } from "lucide-react";
import { getCurrentUser } from "@/lib/session/current-user";
import { getData } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState } from "@/components/shared/empty-state";
import { LessonsFilter } from "@/components/lessons/lessons-filter";
import { formatArabicDate, countWords } from "@/lib/utils/format";

export const metadata = {
  title: "دروسي",
};

export default async function LessonsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; subject?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/lessons");
  const data = getData();
  if (!data) redirect("/login");

  const { q, subject } = await searchParams;
  const lessons = await data.listLessons(user.id, { search: q, subject });

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold text-foreground md:text-2xl">دروسي</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {lessons.length > 0
              ? `${lessons.length.toLocaleString("ar-EG")} درس محفوظ`
              : "كل دروسك في مكان واحد"}
          </p>
        </div>
        <Button asChild size="lg" className="w-full sm:w-auto">
          <Link href="/dashboard/lessons/new">
            <Plus className="me-1.5 h-4 w-4" aria-hidden="true" />
            أضف درسًا جديدًا
          </Link>
        </Button>
      </div>

      <Suspense fallback={<Skeleton className="h-10 w-full" />}>
        <LessonsFilter />
      </Suspense>

      {lessons.length === 0 ? (
        q || subject ? (
          <EmptyState
            icon={BookOpenText}
            title="لا نتائج مطابقة"
            description="جرّب كلمة بحث مختلفة أو امسح التصفية لعرض كل دروسك."
          />
        ) : (
          <EmptyState
            icon={BookOpenText}
            title="لم تضِف أي درس بعد"
            description="الصق نص الدرس الذي تذاكره وسيصبح لديك شرح وملخص وبطاقات واختبار في دقائق."
            actionLabel="أضف أول درس"
            actionHref="/dashboard/lessons/new"
          />
        )
      ) : (
        <div className="grid gap-3 sm:gap-4">
          {lessons.map((lesson) => (
            <Link key={lesson.id} href={`/dashboard/lessons/${lesson.id}`} className="block">
              <Card className="card-hover">
                <CardContent className="p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-foreground">{lesson.title}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {lesson.subject && <Badge variant="secondary">{lesson.subject}</Badge>}
                      {lesson.gradeLevel && (
                        <Badge variant="outline">{lesson.gradeLevel}</Badge>
                      )}
                    </div>
                  </div>
                  <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                    {lesson.content.slice(0, 160)}
                  </p>
                  <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground">
                    <span className="tabular">{countWords(lesson.content)} كلمة</span>
                    <span>آخر تعديل: {formatArabicDate(lesson.updatedAt)}</span>
                  </div>
                  <span className="mt-2 inline-flex items-center gap-0.5 text-xs font-medium text-primary">
                    ادرسه بالذكاء الاصطناعي
                    <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
