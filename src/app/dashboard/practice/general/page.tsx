import { redirect } from "next/navigation";
import { Globe } from "lucide-react";
import { getCurrentUser } from "@/lib/session/current-user";
import { fetchTriviaCategories } from "@/lib/trivia/opentdb";
import { TriviaPractice } from "@/components/trivia/trivia-practice";

export const metadata = {
  title: "ثقافة عامة",
};

export default async function GeneralPracticePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/dashboard/practice/general");

  const categories = await fetchTriviaCategories();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-success/15 text-brand-teal">
          <Globe className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-xl font-bold text-foreground md:text-2xl">ثقافة عامة</h1>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          جولات أسئلة عامة للتسلية وتوسيع معلوماتك — <strong>ليست أسئلة من المنهج
          الدراسي المصري</strong> ولا تُحسب ضمن إحصائيات اختباراتك الدراسية.
        </p>
      </div>

      <TriviaPractice categories={categories} />

      <div className="rounded-xl border border-border bg-card p-4 text-xs leading-relaxed text-muted-foreground">
        <p className="font-semibold text-foreground">المصدر والترخيص</p>
        <p className="mt-1">
          الأسئلة من{" "}
          <a
            href="https://opentdb.com"
            target="_blank"
            rel="noopener noreferrer"
            className="font-latin text-primary hover:underline"
            dir="ltr"
          >
            Open Trivia Database
          </a>{" "}
          — مرخّصة بترخيص{" "}
          <span className="font-latin">CC BY-SA 4.0 Attribution-ShareAlike</span>. الأسئلة
          بالإنجليزية في الأصل وتُعرض كما هي.
        </p>
      </div>
    </div>
  );
}
