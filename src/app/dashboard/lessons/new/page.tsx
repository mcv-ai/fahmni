import { redirect } from "next/navigation";
import { BookPlus } from "lucide-react";
import { getCurrentUser } from "@/lib/session/current-user";
import { getData } from "@/lib/data";
import { LessonForm } from "@/components/lessons/lesson-form";

export const metadata = {
  title: "إضافة درس جديد",
};

export default async function NewLessonPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/lessons/new");
  const data = getData();
  if (!data) redirect("/login");

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
          <BookPlus className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-xl font-bold text-foreground md:text-2xl">أضف درسًا جديدًا</h1>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          الصق نص الدرس كما هو من مذكرتك أو كتابك. كل المخرجات (شرح، ملخص، بطاقات،
          اختبار) ستُبنى على هذا النص حصريًا.
        </p>
      </div>
      <div className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <LessonForm mode="create" />
      </div>
    </div>
  );
}
