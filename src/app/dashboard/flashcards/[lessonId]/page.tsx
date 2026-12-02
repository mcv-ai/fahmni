import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session/current-user";
import { getData } from "@/lib/data";
import { FlashcardPlayer } from "@/components/flashcards/flashcard-player";
import { EmptyState } from "@/components/shared/empty-state";
import { Layers } from "lucide-react";
import Link from "next/link";

export const metadata = {
  title: "مراجعة البطاقات",
};

export default async function FlashcardPlayerPage({
  params,
}: {
  params: Promise<{ lessonId: string }>;
}) {
  const { lessonId } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/dashboard/flashcards/${lessonId}`);
  const data = getData();
  if (!data) redirect("/login");

  const lesson = await data.getLesson(user.id, lessonId);
  if (!lesson) notFound();

  const cards = await data.listFlashcards(user.id, lessonId);

  if (cards.length === 0) {
    return (
      <div className="mx-auto max-w-xl space-y-4">
        <h1 className="text-lg font-bold text-foreground">{lesson.title}</h1>
        <EmptyState
          icon={Layers}
          title="لا بطاقات لهذا الدرس"
          description="ولّد بطاقات مذاكرة من محتوى هذا الدرس بضغطة واحدة."
          actionLabel="ولّد البطاقات من الدرس"
          actionHref={`/dashboard/lessons/${lessonId}`}
        />
        <p className="text-center text-xs text-muted-foreground">
          أو تصفح{" "}
          <Link href="/dashboard/flashcards" className="text-primary hover:underline">
            كل مجموعات بطاقاتك
          </Link>
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl">
      <FlashcardPlayer lessonId={lesson.id} lessonTitle={lesson.title} cards={cards} />
    </div>
  );
}
