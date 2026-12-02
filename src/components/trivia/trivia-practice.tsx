"use client";

import { useState } from "react";
import { Globe, Loader2, RefreshCw, ChevronLeft, ChevronRight, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface SafeQuestion {
  category: string;
  difficulty: string;
  question: string;
  choices: string[];
}

interface TriviaResult {
  questionIndex: number;
  selectedIndex: number;
  correctIndex: number;
  isCorrect: boolean;
}

const DIFFICULTY_LABELS: Record<string, string> = {
  easy: "سهل",
  medium: "متوسط",
  hard: "صعب",
};

/** تدريب الثقافة العامة — أسئلة Open Trivia DB (ليست من المنهج) */
export function TriviaPractice({ categories }: { categories: Array<{ id: number; name: string }> }) {
  const [amount, setAmount] = useState("5");
  const [category, setCategory] = useState("any");
  const [difficulty, setDifficulty] = useState("any");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [questions, setQuestions] = useState<SafeQuestion[] | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [current, setCurrent] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [results, setResults] = useState<TriviaResult[] | null>(null);
  const [score, setScore] = useState<number | null>(null);

  async function start() {
    if (loading) return;
    setLoading(true);
    setError(null);
    setResults(null);
    setScore(null);
    setAnswers({});
    setCurrent(0);
    try {
      const params = new URLSearchParams({ amount });
      if (category !== "any") params.set("category", category);
      if (difficulty !== "any") params.set("difficulty", difficulty);
      const res = await fetch(`/api/trivia?${params.toString()}`);
      const json = (await res.json()) as {
        questions?: SafeQuestion[];
        token?: string;
        message?: string;
      };
      if (!res.ok || !json.questions || !json.token) {
        setError(json.message ?? "تعذّر جلب الأسئلة — أعد المحاولة");
        return;
      }
      setQuestions(json.questions);
      setToken(json.token);
    } catch {
      setError("تعذّر الاتصال — تحقق من شبكتك");
    } finally {
      setLoading(false);
    }
  }

  async function submit() {
    if (!questions || !token || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const ordered = questions.map((_, i) => answers[i] ?? 0);
      const res = await fetch("/api/trivia/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, answers: ordered }),
      });
      const json = (await res.json()) as {
        score?: number;
        results?: TriviaResult[];
        message?: string;
      };
      if (!res.ok || !json.results) {
        setError(json.message ?? "تعذّر التسليم — ابدأ جولة جديدة");
        return;
      }
      setResults(json.results);
      setScore(json.score ?? 0);
    } catch {
      setError("تعذّر الاتصال — أعد المحاولة");
    } finally {
      setSubmitting(false);
    }
  }

  // ===== شاشة الإعداد =====
  if (!questions) {
    return (
      <div className="space-y-5">
        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <div className="grid gap-4 rounded-2xl border border-border bg-card p-5 sm:grid-cols-3 sm:p-6">
          <div className="space-y-2">
            <Label className="text-xs">عدد الأسئلة</Label>
            <Select value={amount} onValueChange={setAmount} disabled={loading}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="5">5 أسئلة</SelectItem>
                <SelectItem value="10">10 أسئلة</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label className="text-xs">الفئة</Label>
            <Select value={category} onValueChange={setCategory} disabled={loading}>
              <SelectTrigger>
                <SelectValue placeholder="كل الفئات" />
              </SelectTrigger>
              <SelectContent className="max-h-72">
                <SelectItem value="any">كل الفئات</SelectItem>
                {categories.map((c) => (
                  <SelectItem key={c.id} value={String(c.id)}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label className="text-xs">الصعوبة</Label>
            <Select value={difficulty} onValueChange={setDifficulty} disabled={loading}>
              <SelectTrigger>
                <SelectValue placeholder="أي صعوبة" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="any">أي صعوبة</SelectItem>
                <SelectItem value="easy">سهل</SelectItem>
                <SelectItem value="medium">متوسط</SelectItem>
                <SelectItem value="hard">صعب</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <Button onClick={start} size="lg" disabled={loading} className="w-full sm:w-auto">
          {loading ? (
            <Loader2 className="me-2 h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Globe className="me-2 h-4 w-4" aria-hidden="true" />
          )}
          {loading ? "جاري جلب الأسئلة…" : "ابدأ جولة"}
        </Button>
        <p className="text-xs leading-relaxed text-muted-foreground">
          ملاحظة: الخدمة تسمح بطلب واحد كل 5 ثوانٍ لكل IP — إن ظهرت رسالة انتظار فبضع
          ثوانٍ وتجرب مجددًا.
        </p>
      </div>
    );
  }

  // ===== شاشة النتيجة =====
  if (results) {
    return (
      <div className="space-y-6">
        <div className="rounded-2xl border border-border bg-card p-6 text-center">
          <p className="tabular text-4xl font-bold text-primary">
            {score}/{questions.length}
          </p>
          <p className="mt-2 text-sm text-muted-foreground">إجابات صحيحة في جولتك</p>
        </div>
        <div className="space-y-3">
          {questions.map((q, i) => {
            const r = results[i];
            return (
              <div
                key={i}
                className={cn(
                  "rounded-xl border p-4",
                  r.isCorrect ? "border-brand-teal/40 bg-success/5" : "border-destructive/40 bg-destructive/5",
                )}
              >
                <div className="mb-2 flex items-start justify-between gap-2">
                  <p className="text-sm font-semibold leading-relaxed text-foreground" dir="auto">
                    {q.question}
                  </p>
                  {r.isCorrect ? (
                    <Check className="h-5 w-5 shrink-0 text-brand-teal" aria-hidden="true" />
                  ) : (
                    <X className="h-5 w-5 shrink-0 text-destructive" aria-hidden="true" />
                  )}
                </div>
                <p className="text-xs text-muted-foreground" dir="auto">
                  {r.isCorrect ? "إجابتك صحيحة: " : "الإجابة الصحيحة: "}
                  <span className="font-semibold text-foreground">{q.choices[r.correctIndex]}</span>
                  {!r.isCorrect && (
                    <>
                      {" "}· اخترت:{" "}
                      <span className="text-destructive">{q.choices[r.selectedIndex]}</span>
                    </>
                  )}
                </p>
              </div>
            );
          })}
        </div>
        <Button onClick={start} size="lg" variant="outline" className="w-full sm:w-auto">
          <RefreshCw className="me-2 h-4 w-4" aria-hidden="true" />
          جولة جديدة
        </Button>
      </div>
    );
  }

  // ===== شاشة الأسئلة =====
  const q = questions[current];
  const isLast = current === questions.length - 1;
  const answeredCount = Object.keys(answers).length;

  return (
    <div className="space-y-5">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span className="tabular font-medium">
          السؤال {current + 1} من {questions.length}
        </span>
        <div className="flex items-center gap-1.5">
          <Badge variant="secondary">{q.category}</Badge>
          {DIFFICULTY_LABELS[q.difficulty] && (
            <Badge variant="outline">{DIFFICULTY_LABELS[q.difficulty]}</Badge>
          )}
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-card p-4 sm:p-6">
        <h2 className="mb-5 text-base font-semibold leading-relaxed text-foreground" dir="auto">
          {q.question}
        </h2>
        <div className="space-y-2.5" role="radiogroup" aria-label="خيارات السؤال">
          {q.choices.map((choice, idx) => {
            const selected = answers[current] === idx;
            return (
              <button
                key={idx}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setAnswers((a) => ({ ...a, [current]: idx }))}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl border px-4 py-3.5 text-start text-sm leading-relaxed transition-colors",
                  selected
                    ? "border-primary bg-accent font-medium text-foreground"
                    : "border-border bg-background text-foreground/85 hover:border-primary/40 hover:bg-secondary/50",
                )}
                dir="auto"
              >
                <span
                  className={cn(
                    "tabular flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold",
                    selected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-muted-foreground/40 text-muted-foreground",
                  )}
                  aria-hidden="true"
                >
                  {["أ", "ب", "ج", "د"][idx] ?? idx + 1}
                </span>
                {choice}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          size="lg"
          disabled={current === 0}
          onClick={() => setCurrent((c) => Math.max(0, c - 1))}
        >
          <ChevronRight className="me-1 h-4 w-4" aria-hidden="true" />
          السابق
        </Button>
        {isLast ? (
          <Button size="lg" onClick={submit} disabled={submitting || answeredCount < questions.length}>
            {submitting && <Loader2 className="me-2 h-4 w-4 animate-spin" aria-hidden="true" />}
            {answeredCount < questions.length
              ? `باقي ${questions.length - answeredCount} أسئلة`
              : "تسليم الجولة"}
          </Button>
        ) : (
          <Button
            size="lg"
            onClick={() => setCurrent((c) => Math.min(questions.length - 1, c + 1))}
          >
            التالي
            <ChevronLeft className="ms-1 h-4 w-4" aria-hidden="true" />
          </Button>
        )}
      </div>
    </div>
  );
}
