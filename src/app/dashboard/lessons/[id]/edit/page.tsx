import { notFound, redirect } from "next/navigation";
import { Pencil } from "lucide-react";
import Link from "next/link";
import { getCurrentUser } from "@/lib/session/current-user";
import { getData } from "@/lib/data";
import { LessonForm } from "@/components/lessons/lesson-form";

export const metadata = {
  title: "تعديل الدرس",
};

export default async function EditLessonPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/dashboard/lessons/${id}/edit`);
  const data = getData();
  if (!data) redirect("/login");

  const lesson = await data.getLesson(user.id, id);
  if (!lesson) notFound();

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-6">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-secondary text-primary">
          <Pencil className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-xl font-bold text-foreground md:text-2xl">تعديل الدرس</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          {lesson.title} —{" "}
          <Link href={`/dashboard/lessons/${lesson.id}`} className="text-primary hover:underline">
            الرجوع لصفحة الدرس
          </Link>
        </p>
      </div>
      <div className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <LessonForm lesson={lesson} mode="edit" />
      </div>
    </div>
  );
}
