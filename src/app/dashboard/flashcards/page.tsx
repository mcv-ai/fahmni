import Link from "next/link";
import { redirect } from "next/navigation";
import { Layers, ChevronLeft } from "lucide-react";
import { getCurrentUser } from "@/lib/session/current-user";
import { getData } from "@/lib/data";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/shared/empty-state";

export const metadata = {
  title: "بطاقاتي",
};

export default async function FlashcardsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/flashcards");
  const data = getData();
  if (!data) redirect("/login");

  const lessons = await data.listLessons(user.id);
  const lessonsWithCards = await Promise.all(
    lessons.map(async (lesson) => ({
      lesson,
      cards: await data.listFlashcards(user.id, lesson.id),
    })),
  );
  const withCards = lessonsWithCards.filter((x) => x.cards.length > 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-foreground md:text-2xl">بطاقاتي</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          مجموعات البطاقات المولّدة من دروسك — للمراجعة السريعة من الموبايل.
        </p>
      </div>

      {withCards.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="لا بطاقات بعد"
          description="افتح أي درس من دروسك واضغط «أنشئ بطاقات مذاكرة» — سؤال على الوجه وإجابة على الظهر."
          actionLabel="اذهب لدروسي"
          actionHref="/dashboard/lessons"
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
          {withCards.map(({ lesson, cards }) => {
            const known = cards.filter((c) => c.reviewStatus === "known").length;
            const review = cards.filter((c) => c.reviewStatus === "review").length;
            return (
              <Link key={lesson.id} href={`/dashboard/flashcards/${lesson.id}`} className="block">
                <Card className="card-hover h-full">
                  <CardContent className="p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate font-semibold text-foreground">{lesson.title}</p>
                      <Badge variant="secondary" className="tabular shrink-0">
                        {cards.length} بطاقة
                      </Badge>
                    </div>
                    {lesson.subject && (
                      <p className="mt-1 text-xs text-muted-foreground">{lesson.subject}</p>
                    )}
                    <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
                      {known > 0 && (
                        <span className="tabular rounded-full bg-success/15 px-2.5 py-1 font-medium text-brand-teal">
                          أعرفها: {known}
                        </span>
                      )}
                      {review > 0 && (
                        <span className="tabular rounded-full bg-warning/15 px-2.5 py-1 font-medium text-brand-amber">
                          تحتاج مراجعة: {review}
                        </span>
                      )}
                      {known === 0 && review === 0 && (
                        <span className="rounded-full bg-secondary px-2.5 py-1 font-medium text-muted-foreground">
                          لم تبدأ المراجعة
                        </span>
                      )}
                    </div>
                    <span className="mt-3 inline-flex items-center gap-0.5 text-xs font-medium text-primary">
                      ابدأ المراجعة
                      <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
