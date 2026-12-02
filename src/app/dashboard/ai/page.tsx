import Link from "next/link";
import { redirect } from "next/navigation";
import { Sparkles, ChevronLeft, BookOpenText } from "lucide-react";
import { getCurrentUser } from "@/lib/session/current-user";
import { getData } from "@/lib/data";
import { activeProviderName } from "@/lib/ai/provider";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { EmptyState } from "@/components/shared/empty-state";
import { formatArabicDate } from "@/lib/utils/format";

export const metadata = {
  title: "المذاكرة الذكية",
};

export default async function AiHubPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/ai");
  const data = getData();
  if (!data) redirect("/login");

  const lessons = await data.listRecentLessons(user.id, 20);
  const aiReady = activeProviderName() !== null;

  return (
    <div className="space-y-6">
      <div>
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
          <Sparkles className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-xl font-bold text-foreground md:text-2xl">المذاكرة الذكية</h1>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          اختر درسًا لتشرحه أو تلخصه أو تسأل عنه أو تخرّج منه اختبارًا وبطاقات.
        </p>
      </div>

      {!aiReady && (
        <Alert>
          <AlertDescription className="leading-relaxed">
            مزوّد الذكاء الاصطناعي غير مربوط بعد — كل شيء يعمل فور إضافة{" "}
            <span className="font-latin text-xs">GEMINI_API_KEY</span> (راجع{" "}
            <span className="font-latin text-xs">GEMINI_SETUP.md</span>).
          </AlertDescription>
        </Alert>
      )}

      {lessons.length === 0 ? (
        <EmptyState
          icon={BookOpenText}
          title="لا دروس للمذاكرة بعد"
          description="أضف أول درس لك ثم عد هنا — الشرح والملخص والاختبارات كلها تبدأ من درس واحد."
          actionLabel="أضف درسًا"
          actionHref="/dashboard/lessons/new"
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
          {lessons.map((lesson) => (
            <Link key={lesson.id} href={`/dashboard/lessons/${lesson.id}`} className="block">
              <Card className="card-hover h-full">
                <CardContent className="p-4 sm:p-5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate font-semibold text-foreground">{lesson.title}</p>
                    {lesson.subject && (
                      <Badge variant="secondary" className="shrink-0">
                        {lesson.subject}
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1.5 line-clamp-1 text-xs text-muted-foreground">
                    {lesson.content.slice(0, 80)}
                  </p>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-[11px] text-muted-foreground">
                      آخر تعديل: {formatArabicDate(lesson.updatedAt)}
                    </span>
                    <span className="inline-flex items-center gap-0.5 text-xs font-medium text-primary">
                      ابدأ المذاكرة
                      <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
