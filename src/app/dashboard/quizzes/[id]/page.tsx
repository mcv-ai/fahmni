import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/session/current-user";
import { getData } from "@/lib/data";
import { QuizPlayer } from "@/components/quizzes/quiz-player";

export const metadata = {
  title: "حل الاختبار",
};

export default async function TakeQuizPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/dashboard/quizzes/${id}`);
  const data = getData();
  if (!data) redirect("/login");

  const quiz = await data.getQuizMeta(user.id, id);
  if (!quiz) notFound();

  // أسئلة آمنة — بدون الإجابات الصحيحة نهائيًا
  const questions = await data.getQuizQuestionsSafe(user.id, id);
  if (!questions || questions.length === 0) notFound();

  return (
    <div className="mx-auto max-w-2xl">
      <QuizPlayer quiz={quiz} questions={questions} />
    </div>
  );
}
