import Link from "next/link";
import { redirect } from "next/navigation";
import {
  BookOpenText,
  ListChecks,
  Layers,
  ClipboardCheck,
  Plus,
  ChevronLeft,
  TrendingUp,
  Sparkles,
  Globe,
  Percent,
} from "lucide-react";
import { getCurrentUser } from "@/lib/session/current-user";
import { getData } from "@/lib/data";
import { STAGE_LABELS } from "@/lib/config";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { EmptyState } from "@/components/shared/empty-state";
import { formatArabicDate } from "@/lib/utils/format";

export const metadata = {
  title: "لوحة الطالب",
};

function StatCard({
  icon: Icon,
  label,
  value,
  suffix,
  href,
}: {
  icon: typeof BookOpenText;
  label: string;
  value: string | number;
  suffix?: string;
  href: string;
}) {
  return (
    <Link href={href} className="block">
      <Card className="card-hover h-full">
        <CardContent className="flex items-center gap-4 p-4 sm:p-5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs text-muted-foreground">{label}</p>
            <p className="tabular text-xl font-bold text-foreground">
              {value}
              {suffix && <span className="ms-1 text-xs font-medium text-muted-foreground">{suffix}</span>}
            </p>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard");
  const data = getData();
  if (!data) redirect("/login");

  const profile = await data.getProfile(user.id);
  if (!profile?.displayName) {
    redirect("/dashboard/onboarding");
  }

  const [stats, recentLessons, recentAttempts] = await Promise.all([
    data.getDashboardStats(user.id),
    data.listRecentLessons(user.id, 3),
    data.listRecentAttempts(user.id, 3),
  ]);

  const hasAnyData = stats.lessonCount > 0 || stats.attemptCount > 0;
  const lastAttempt = recentAttempts[0];
  const stageLabel = profile.educationStage ? STAGE_LABELS[profile.educationStage] : null;

  return (
    <div className="space-y-8">
      {/* الترحيب */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-xl font-bold text-foreground md:text-2xl">
            أهلًا يا {profile.displayName} 👋
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {stageLabel ? `${stageLabel}${profile.gradeLevel ? ` — ${profile.gradeLevel}` : ""} · ` : ""}
            جاهز نذاكر النهاردة؟
          </p>
        </div>
        <Button asChild size="lg" className="w-full sm:w-auto">
          <Link href="/dashboard/lessons/new">
            <Plus className="me-1.5 h-4 w-4" aria-hidden="true" />
            أضف درسًا جديدًا
          </Link>
        </Button>
      </div>

      {/* الإحصائيات الحقيقية */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard icon={BookOpenText} label="دروس محفوظة" value={stats.lessonCount} href="/dashboard/lessons" />
        <StatCard icon={Layers} label="بطاقات مذاكرة" value={stats.flashcardCount} href="/dashboard/flashcards" />
        <StatCard icon={ListChecks} label="اختبارات جاهزة" value={stats.quizCount} href="/dashboard/quizzes" />
        <StatCard
          icon={ClipboardCheck}
          label={stats.attemptCount > 0 ? "آخر نتيجة" : "اختبارات مكتملة"}
          value={
            lastAttempt ? `${lastAttempt.score}/${lastAttempt.totalQuestions}` : stats.attemptCount
          }
          href="/dashboard/quizzes"
        />
      </div>

      {/* متابعة المذاكرة */}
      <Card>
        <CardContent className="p-5">
          <div className="mb-4 flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-brand-teal" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-foreground">تابع مذاكرتك</h2>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <p className="text-xs text-muted-foreground">متوسط الدرجات</p>
              <p className="tabular mt-1 text-lg font-bold text-foreground">
                {stats.averageScore !== null ? `${stats.averageScore}%` : "—"}
              </p>
              {stats.attemptCount > 0 && stats.averageScore !== null && (
                <Progress value={stats.averageScore} className="mt-2 h-1.5" aria-label={`متوسط الدرجات ${stats.averageScore} بالمئة`} />
              )}
            </div>
            <div>
              <p className="text-xs text-muted-foreground">محاولات اختبار مكتملة</p>
              <p className="tabular mt-1 text-lg font-bold text-foreground">{stats.attemptCount}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground">استخدام أدوات AI اليوم</p>
              <p className="tabular mt-1 text-lg font-bold text-foreground">
                {stats.aiUsageToday}/{stats.aiDailyLimit}
              </p>
              <Progress
                value={(stats.aiUsageToday / Math.max(1, stats.aiDailyLimit)) * 100}
                className="mt-2 h-1.5"
                aria-label={`استخدام اليوم ${stats.aiUsageToday} من ${stats.aiDailyLimit}`}
              />
            </div>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">
            كل الأرقام أعلاه من نشاطك الفعلي — لا نعرض بيانات تجريبية في لوحتك.
          </p>
        </CardContent>
      </Card>

      {!hasAnyData ? (
        <EmptyState
          icon={Sparkles}
          title="لوحتك فاضية — يبدأ كل شيء بدرس واحد"
          description="انسخ درسًا يصعب عليك من مذكرتك أو كتابك، والصقه هنا. سيتحول إلى شرح مبسط وملخص وبطاقات واختبار."
          actionLabel="أضف أول درس"
          actionHref="/dashboard/lessons/new"
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          {/* آخر الدروس */}
          <section aria-labelledby="recent-lessons">
            <div className="mb-3 flex items-center justify-between">
              <h2 id="recent-lessons" className="text-base font-semibold text-foreground">
                آخر دروسك
              </h2>
              <Link href="/dashboard/lessons" className="flex items-center gap-0.5 text-xs font-medium text-primary hover:underline">
                الكل
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
            {recentLessons.length === 0 ? (
              <EmptyState
                icon={BookOpenText}
                title="لا دروس بعد"
                description="ابدأ بإضافة أول درس لك."
                actionLabel="أضف درسًا"
                actionHref="/dashboard/lessons/new"
                className="py-8"
              />
            ) : (
              <div className="space-y-3">
                {recentLessons.map((lesson) => (
                  <Link key={lesson.id} href={`/dashboard/lessons/${lesson.id}`} className="block">
                    <Card className="card-hover">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between gap-3">
                          <p className="truncate font-semibold text-foreground">{lesson.title}</p>
                          {lesson.subject && <Badge variant="secondary">{lesson.subject}</Badge>}
                        </div>
                        <p className="mt-1.5 line-clamp-1 text-xs text-muted-foreground">
                          {lesson.content.slice(0, 90)}
                        </p>
                        <p className="mt-2 text-[11px] text-muted-foreground">
                          آخر تعديل: {formatArabicDate(lesson.updatedAt)}
                        </p>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            )}
          </section>

          {/* آخر الاختبارات */}
          <section aria-labelledby="recent-attempts">
            <div className="mb-3 flex items-center justify-between">
              <h2 id="recent-attempts" className="text-base font-semibold text-foreground">
                آخر اختباراتك
              </h2>
              <Link href="/dashboard/quizzes" className="flex items-center gap-0.5 text-xs font-medium text-primary hover:underline">
                الكل
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
            {recentAttempts.length === 0 ? (
              <EmptyState
                icon={Percent}
                title="لا نتائج بعد"
                description="أنشئ اختبارًا من أي درس ثم حله لترى نتيجتك هنا."
                actionLabel="اذهب لدروسي"
                actionHref="/dashboard/lessons"
                className="py-8"
              />
            ) : (
              <div className="space-y-3">
                {recentAttempts.map((attempt) => {
                  const pct = Math.round((attempt.score / Math.max(1, attempt.totalQuestions)) * 100);
                  return (
                    <Link
                      key={attempt.id}
                      href={`/dashboard/quizzes/${attempt.quizId}/result/${attempt.id}`}
                      className="block"
                    >
                      <Card className="card-hover">
                        <CardContent className="flex items-center justify-between gap-3 p-4">
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-foreground">{attempt.quizTitle}</p>
                            <p className="mt-1 text-[11px] text-muted-foreground">
                              {formatArabicDate(attempt.completedAt)}
                            </p>
                          </div>
                          <Badge variant={pct >= 70 ? "default" : pct >= 50 ? "secondary" : "destructive"} className={pct >= 70 ? "bg-brand-teal text-white" : ""}>
                            {attempt.score}/{attempt.totalQuestions}
                          </Badge>
                        </CardContent>
                      </Card>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* روابط سريعة */}
      <div className="grid gap-3 sm:grid-cols-2">
        <Link href="/dashboard/ai" className="block">
          <Card className="card-hover h-full bg-accent/50">
            <CardContent className="flex items-center gap-3 p-4">
              <Sparkles className="h-8 w-8 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-foreground">المذاكرة الذكية</p>
                <p className="text-xs text-muted-foreground">اشرح، لخّص، واسأل عن أي درس</p>
              </div>
            </CardContent>
          </Card>
        </Link>
        <Link href="/dashboard/practice/general" className="block">
          <Card className="card-hover h-full">
            <CardContent className="flex items-center gap-3 p-4">
              <Globe className="h-8 w-8 shrink-0 text-brand-teal" aria-hidden="true" />
              <div>
                <p className="text-sm font-semibold text-foreground">ثقافة عامة</p>
                <p className="text-xs text-muted-foreground">أسئلة متنوعة للتسلية والتوسع — ليست من المنهج</p>
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  );
}
