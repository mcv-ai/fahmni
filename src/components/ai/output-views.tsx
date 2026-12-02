"use client";

import {
  BookOpen,
  FileText,
  KeyRound,
  HelpCircle,
  Lightbulb,
  AlertTriangle,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type {
  ExplanationOutput,
  SummaryOutput,
  KeyTermsOutput,
  AskOutput,
} from "@/lib/ai/schemas";

/** بطاقة تنبيه للمعلومات غير الموجودة في الدرس */
export function UncertainList({ items }: { items: string[] }) {
  if (!items || items.length === 0) return null;
  return (
    <div className="rounded-lg border border-warning/30 bg-warning/10 p-3 text-xs leading-relaxed text-foreground/80">
      <div className="mb-1.5 flex items-center gap-1.5 font-semibold">
        <AlertTriangle className="h-3.5 w-3.5 text-brand-amber" aria-hidden="true" />
        غير موجود في الدرس
      </div>
      <ul className="list-inside list-disc space-y-1 text-muted-foreground">
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

export function ExplanationView({ output }: { output: ExplanationOutput }) {
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <BookOpen className="h-4 w-4 text-primary" aria-hidden="true" />
        <h4 className="text-base font-bold text-foreground">{output.title}</h4>
      </div>
      <p className="text-sm leading-loose text-foreground/90">{output.intro}</p>
      <div className="space-y-4">
        {output.sections.map((section, i) => (
          <section key={i} className="rounded-xl border border-border bg-background p-4">
            <h5 className="mb-2 text-sm font-semibold text-primary">{section.heading}</h5>
            <p className="whitespace-pre-line text-sm leading-loose text-foreground/85">
              {section.body}
            </p>
          </section>
        ))}
      </div>
      {output.difficult_words.length > 0 && (
        <div>
          <h5 className="mb-2 text-sm font-semibold text-foreground">كلمات لازم تعرفها</h5>
          <dl className="grid gap-2 sm:grid-cols-2">
            {output.difficult_words.map((w, i) => (
              <div key={i} className="rounded-lg bg-secondary/60 px-3 py-2">
                <dt className="text-xs font-bold text-secondary-foreground">{w.word}</dt>
                <dd className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{w.meaning}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}
      {output.analogy && (
        <div className="rounded-xl border border-brand-teal/30 bg-success/10 p-4">
          <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <Lightbulb className="h-4 w-4 text-brand-teal" aria-hidden="true" />
            تشبيه يقرب الفكرة
          </div>
          <p className="text-sm leading-relaxed text-foreground/85">{output.analogy.text}</p>
          <p className="mt-1.5 text-[11px] text-muted-foreground">{output.analogy.note}</p>
        </div>
      )}
      {output.check_question && (
        <details className="rounded-xl border border-border bg-background p-4">
          <summary className="cursor-pointer text-sm font-semibold text-primary">
            اختبر فهمك: {output.check_question.question}
          </summary>
          <p className="mt-2 text-sm leading-relaxed text-foreground/80">
            {output.check_question.answer}
          </p>
        </details>
      )}
      <UncertainList items={output.out_of_lesson_notes ?? []} />
    </div>
  );
}

export function SummaryView({ output }: { output: SummaryOutput }) {
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2">
        <FileText className="h-4 w-4 text-primary" aria-hidden="true" />
        <h4 className="text-base font-bold text-foreground">{output.title}</h4>
      </div>
      <p className="rounded-xl bg-secondary/60 p-4 text-sm leading-loose text-foreground/90">
        {output.short_summary}
      </p>
      <div>
        <h5 className="mb-2 text-sm font-semibold text-foreground">أهم النقاط</h5>
        <ol className="space-y-2">
          {output.key_points.map((point, i) => (
            <li key={i} className="flex items-start gap-2.5 text-sm leading-relaxed text-foreground/85">
              <span className="tabular mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                {i + 1}
              </span>
              {point}
            </li>
          ))}
        </ol>
      </div>
      {output.key_terms.length > 0 && (
        <div>
          <h5 className="mb-2 text-sm font-semibold text-foreground">أهم المصطلحات</h5>
          <div className="grid gap-2 sm:grid-cols-2">
            {output.key_terms.map((t, i) => (
              <div key={i} className="rounded-lg border border-border p-3">
                <p className="text-xs font-bold text-primary">{t.term}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{t.definition}</p>
              </div>
            ))}
          </div>
        </div>
      )}
      <UncertainList items={output.not_found_or_uncertain ?? []} />
    </div>
  );
}

export function KeyTermsView({ output }: { output: KeyTermsOutput }) {
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <KeyRound className="h-4 w-4 text-primary" aria-hidden="true" />
        <h4 className="text-base font-bold text-foreground">
          أهم مصطلحات الدرس ({output.terms.length})
        </h4>
      </div>
      <div className="grid gap-2.5 sm:grid-cols-2">
        {output.terms.map((t, i) => (
          <div key={i} className="rounded-xl border border-border bg-background p-4">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-bold text-primary">{t.term}</p>
              <Badge variant="secondary" className="shrink-0">مصطلح</Badge>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{t.definition}</p>
            {t.example && (
              <p className="mt-2 rounded-md bg-secondary/60 px-2.5 py-1.5 text-[11px] leading-relaxed text-foreground/75">
                مثال: {t.example}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function AskView({ output, question }: { output: AskOutput; question: string }) {
  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-brand-blue/30 bg-accent/50 p-4">
        <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-accent-foreground">
          <HelpCircle className="h-4 w-4" aria-hidden="true" />
          سؤالك
        </div>
        <p className="text-sm leading-relaxed text-foreground/90">{question}</p>
      </div>
      <div className="rounded-xl border border-border bg-background p-4">
        <p className="whitespace-pre-line text-sm leading-loose text-foreground/85">{output.answer}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {output.found_in_lesson ? (
            <Badge className="gap-1 bg-brand-teal text-white">
              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
              مبنية على نص الدرس
            </Badge>
          ) : (
            <Badge variant="outline" className="gap-1 border-warning/50 text-foreground">
              <XCircle className="h-3.5 w-3.5 text-brand-amber" aria-hidden="true" />
              غير موجودة في الدرس
            </Badge>
          )}
        </div>
        {output.related_part && (
          <blockquote className="mt-3 border-s-2 border-brand-blue/40 ps-3 text-xs leading-relaxed text-muted-foreground">
            «{output.related_part}»
          </blockquote>
        )}
        {output.note && (
          <p className="mt-2 rounded-md bg-warning/10 px-3 py-2 text-[11px] leading-relaxed text-foreground/75">
            ملاحظة: {output.note}
          </p>
        )}
      </div>
    </div>
  );
}

/** عارض المحتوى المحفوظ في تبويب "المحفوظات" حسب النوع */
export function SavedOutputView({
  type,
  content,
  question,
}: {
  type: string;
  content: unknown;
  question?: string;
}) {
  switch (type) {
    case "explanation":
      return <ExplanationView output={content as ExplanationOutput} />;
    case "summary":
      return <SummaryView output={content as SummaryOutput} />;
    case "key_terms":
      return <KeyTermsView output={content as KeyTermsOutput} />;
    case "ask":
      return <AskView output={content as AskOutput} question={question ?? "سؤال"} />;
    default:
      return null;
  }
}
