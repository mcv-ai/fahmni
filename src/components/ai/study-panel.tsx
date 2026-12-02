"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  FileText,
  KeyRound,
  HelpCircle,
  ListChecks,
  Layers,
  BookMarked,
  Loader2,
  Save,
  X,
  ShieldAlert,
  KeyRound as KeyIcon,
  ChevronLeft,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { AiDisclaimer } from "@/components/shared/ai-disclaimer";
import {
  ExplanationView,
  SummaryView,
  KeyTermsView,
  AskView,
  SavedOutputView,
} from "@/components/ai/output-views";
import type {
  ExplanationOutput,
  SummaryOutput,
  KeyTermsOutput,
  AskOutput,
} from "@/lib/ai/schemas";
import type { StudyOutput } from "@/types/domain";

interface StudyPanelProps {
  lessonId: string;
  aiReady: boolean;
  aiHint?: string;
  initialUsageToday: number;
  dailyLimit: number;
  savedOutputs: StudyOutput[];
}

interface QuizGenResult {
  quizId: string;
  title: string;
  questionCount: number;
}

const TYPE_LABELS: Record<string, string> = {
  explanation: "شرح",
  summary: "ملخص",
  key_terms: "مصطلحات",
  ask: "سؤال وجواب",
};

export function StudyPanel({
  lessonId,
  aiReady,
  aiHint,
  initialUsageToday,
  dailyLimit,
  savedOutputs,
}: StudyPanelProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [genError, setGenError] = useState<string | null>(null);
  const [usageToday, setUsageToday] = useState(initialUsageToday);

  // حالة كل عملية
  const [explainLevel, setExplainLevel] = useState("medium");
  const [explainOut, setExplainOut] = useState<ExplanationOutput | null>(null);
  const [explainSaved, setExplainSaved] = useState(false);

  const [summaryLength, setSummaryLength] = useState("medium");
  const [summaryOut, setSummaryOut] = useState<SummaryOutput | null>(null);
  const [summarySaved, setSummarySaved] = useState(false);

  const [termsOut, setTermsOut] = useState<KeyTermsOutput | null>(null);
  const [termsSaved, setTermsSaved] = useState(false);

  const [question, setQuestion] = useState("");
  const [askHistory, setAskHistory] = useState<Array<{ q: string; out: AskOutput }>>([]);
  const [lastAskSaved, setLastAskSaved] = useState(false);

  const [quizCount, setQuizCount] = useState("5");
  const [quizDifficulty, setQuizDifficulty] = useState("medium");
  const [quizResult, setQuizResult] = useState<QuizGenResult | null>(null);

  const [cardsResult, setCardsResult] = useState<{ count: number } | null>(null);

  async function callOp(op: string, body: Record<string, unknown>) {
    if (busy) return null;
    setBusy(op);
    setGenError(null);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const res = await fetch(`/api/ai/${op}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId, ...body }),
        signal: controller.signal,
      });
      const json = (await res.json()) as Record<string, unknown> & { message?: string };
      if (!res.ok) {
        setGenError(json.message ?? "حدث خطأ غير متوقع — أعد المحاولة");
        return null;
      }
      if (typeof json.remainingToday === "number") {
        setUsageToday(dailyLimit - json.remainingToday);
      } else {
        setUsageToday((u) => Math.min(dailyLimit, u + 1));
      }
      return json;
    } catch (e) {
      if ((e as Error).name === "AbortError") return null;
      setGenError("تعذّر الاتصال — تحقق من اتصالك وأعد المحاولة");
      return null;
    } finally {
      setBusy(null);
      abortRef.current = null;
    }
  }

  async function saveOutput(outputType: string, content: unknown, onSaved: () => void) {
    try {
      const res = await fetch("/api/ai/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lessonId, outputType, content }),
      });
      const json = (await res.json()) as { message?: string };
      if (!res.ok) {
        toast({ title: "تعذّر الحفظ", description: json.message ?? "أعد المحاولة", variant: "destructive" });
        return;
      }
      onSaved();
      toast({ title: "تم الحفظ في الدرس ✓", description: "تقدر ترجعه من تبويب «المحفوظات»" });
      router.refresh();
    } catch {
      toast({ title: "تعذّر الحفظ", description: "تحقق من اتصالك", variant: "destructive" });
    }
  }

  const privacyNotice = (
    <p className="text-[11px] leading-relaxed text-muted-foreground">
      <ShieldAlert className="me-1 inline h-3 w-3 align-[-1px]" aria-hidden="true" />
      عند الضغط يُرسَل نص الدرس إلى خدمة التوليد لمعالجته — بدون أي بيانات حساب.
    </p>
  );

  function LoadingBlock(message: string) {
    return (
      <div className="flex items-center justify-between rounded-xl border border-border bg-muted/40 p-4">
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
          {message}
        </div>
        <Button variant="outline" size="sm" onClick={() => abortRef.current?.abort()}>
          <X className="me-1 h-3.5 w-3.5" aria-hidden="true" />
          إلغاء
        </Button>
      </div>
    );
  }

  function SaveButton({ onClick, disabled }: { onClick: () => void; disabled: boolean }) {
    return (
      <Button onClick={onClick} disabled={disabled} variant="outline" size="sm" className="gap-1.5">
        <Save className="h-4 w-4" aria-hidden="true" />
        {disabled ? "محفوظ ✓" : "حفظ في الدرس"}
      </Button>
    );
  }

  if (!aiReady) {
    return (
      <Alert>
        <KeyIcon className="h-4 w-4" aria-hidden="true" />
        <AlertDescription className="leading-relaxed">
          أدوات المذاكرة الذكية تنتظر ربط مفتاح <span className="font-latin">Gemini</span>.
          {aiHint ? ` ${aiHint}` : ""} راجع{" "}
          <span className="font-latin text-xs">GEMINI_SETUP.md</span> — كل شيء سيعمل فور
          إضافة المفتاح.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
          مذاكرة هذا الدرس بالذكاء الاصطناعي
        </div>
        <Badge variant={usageToday >= dailyLimit ? "destructive" : "secondary"} className="tabular">
          استخدام اليوم: {usageToday}/{dailyLimit}
        </Badge>
      </div>

      <AiDisclaimer />

      <Tabs defaultValue="explain" dir="rtl">
        <TabsList className="h-auto w-full flex-wrap justify-start gap-1 bg-secondary/70 p-1">
          <TabsTrigger value="explain" className="gap-1.5 text-xs sm:text-sm">الشرح</TabsTrigger>
          <TabsTrigger value="summary" className="gap-1.5 text-xs sm:text-sm">الملخص</TabsTrigger>
          <TabsTrigger value="terms" className="gap-1.5 text-xs sm:text-sm">المصطلحات</TabsTrigger>
          <TabsTrigger value="ask" className="gap-1.5 text-xs sm:text-sm">اسأل عن الدرس</TabsTrigger>
          <TabsTrigger value="quiz" className="gap-1.5 text-xs sm:text-sm">اختبار</TabsTrigger>
          <TabsTrigger value="cards" className="gap-1.5 text-xs sm:text-sm">بطاقات</TabsTrigger>
          <TabsTrigger value="saved" className="gap-1.5 text-xs sm:text-sm">
            المحفوظات{savedOutputs.length > 0 ? ` (${savedOutputs.length})` : ""}
          </TabsTrigger>
        </TabsList>

        {genError && (
          <Alert variant="destructive" className="mt-3">
            <AlertDescription>{genError}</AlertDescription>
          </Alert>
        )}

        {/* ===== الشرح ===== */}
        <TabsContent value="explain" className="mt-4 space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-48">
              <Label htmlFor="level" className="mb-1.5 block text-xs">مستوى الشرح</Label>
              <Select value={explainLevel} onValueChange={setExplainLevel} disabled={busy === "explain"}>
                <SelectTrigger id="level">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="very_simple">بسيط جدًا</SelectItem>
                  <SelectItem value="medium">متوسط</SelectItem>
                  <SelectItem value="detailed">تفصيلي</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button
              onClick={() => callOp("explain", { level: explainLevel }).then((json) => {
                if (json) {
                  setExplainOut(json.output as ExplanationOutput);
                  setExplainSaved(false);
                }
              })}
              disabled={busy !== null || usageToday >= dailyLimit}
            >
              {busy === "explain" ? <Loader2 className="me-1.5 h-4 w-4 animate-spin" aria-hidden="true" /> : <Sparkles className="me-1.5 h-4 w-4" aria-hidden="true" />}
              اشرح الدرس
            </Button>
            {privacyNotice}
          </div>
          {busy === "explain" && LoadingBlock("بنجهز لك شرحًا على مستواك…")}
          {explainOut && busy !== "explain" && (
            <div className="space-y-4">
              <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
                <ExplanationView output={explainOut} />
              </div>
              <SaveButton
                disabled={explainSaved}
                onClick={() => saveOutput("explanation", explainOut, () => setExplainSaved(true))}
              />
            </div>
          )}
        </TabsContent>

        {/* ===== الملخص ===== */}
        <TabsContent value="summary" className="mt-4 space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-48">
              <Label htmlFor="len" className="mb-1.5 block text-xs">طول الملخص</Label>
              <Select value={summaryLength} onValueChange={setSummaryLength} disabled={busy === "summarize"}>
                <SelectTrigger id="len">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="short">قصير</SelectItem>
                  <SelectItem value="medium">متوسط</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button
              onClick={() => callOp("summarize", { length: summaryLength }).then((json) => {
                if (json) {
                  setSummaryOut(json.output as SummaryOutput);
                  setSummarySaved(false);
                }
              })}
              disabled={busy !== null || usageToday >= dailyLimit}
            >
              {busy === "summarize" ? <Loader2 className="me-1.5 h-4 w-4 animate-spin" aria-hidden="true" /> : <FileText className="me-1.5 h-4 w-4" aria-hidden="true" />}
              لخّص الدرس
            </Button>
            {privacyNotice}
          </div>
          {busy === "summarize" && LoadingBlock("بنلخص لك أهم الأفكار…")}
          {summaryOut && busy !== "summarize" && (
            <div className="space-y-4">
              <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
                <SummaryView output={summaryOut} />
              </div>
              <SaveButton
                disabled={summarySaved}
                onClick={() => saveOutput("summary", summaryOut, () => setSummarySaved(true))}
              />
            </div>
          )}
        </TabsContent>

        {/* ===== المصطلحات ===== */}
        <TabsContent value="terms" className="mt-4 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <Button
              onClick={() => callOp("key-terms", {}).then((json) => {
                if (json) {
                  setTermsOut(json.output as KeyTermsOutput);
                  setTermsSaved(false);
                }
              })}
              disabled={busy !== null || usageToday >= dailyLimit}
            >
              {busy === "key-terms" ? <Loader2 className="me-1.5 h-4 w-4 animate-spin" aria-hidden="true" /> : <KeyRound className="me-1.5 h-4 w-4" aria-hidden="true" />}
              استخرج أهم المصطلحات
            </Button>
            {privacyNotice}
          </div>
          {busy === "key-terms" && LoadingBlock("بنجمع لك المصطلحات المهمة…")}
          {termsOut && busy !== "key-terms" && (
            <div className="space-y-4">
              <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
                <KeyTermsView output={termsOut} />
              </div>
              <SaveButton
                disabled={termsSaved}
                onClick={() => saveOutput("key_terms", termsOut, () => setTermsSaved(true))}
              />
            </div>
          )}
        </TabsContent>

        {/* ===== اسأل ===== */}
        <TabsContent value="ask" className="mt-4 space-y-4">
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (question.trim().length < 5 || busy) return;
              const q = question.trim();
              callOp("ask", { question: q }).then((json) => {
                if (json) {
                  setAskHistory((h) => [{ q, out: json.output as AskOutput }, ...h]);
                  setLastAskSaved(false);
                  setQuestion("");
                }
              });
            }}
          >
            <div className="space-y-2">
              <Label htmlFor="question" className="text-xs">سؤالك عن الدرس</Label>
              <Textarea
                id="question"
                placeholder="مثال: إيه الفرق بين الفسطاط والقاهرة في الدرس ده؟"
                value={question}
                onChange={(e) => setQuestion(e.target.value.slice(0, 500))}
                dir="auto"
                className="min-h-20"
                maxLength={500}
              />
              <p className="tabular text-[11px] text-muted-foreground">{question.length}/500</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" disabled={busy !== null || question.trim().length < 5 || usageToday >= dailyLimit}>
                {busy === "ask" ? <Loader2 className="me-1.5 h-4 w-4 animate-spin" aria-hidden="true" /> : <HelpCircle className="me-1.5 h-4 w-4" aria-hidden="true" />}
                اسأل
              </Button>
              {privacyNotice}
            </div>
          </form>
          {busy === "ask" && LoadingBlock("بندور لك على الإجابة في الدرس…")}
          {askHistory.length > 0 && (
            <div className="space-y-5">
              {askHistory.map((item, i) => (
                <div key={i} className="space-y-3">
                  <div className="rounded-xl border border-border bg-card p-4 sm:p-5">
                    <AskView output={item.out} question={item.q} />
                  </div>
                  {i === 0 && (
                    <SaveButton
                      disabled={lastAskSaved}
                      onClick={() =>
                        saveOutput("ask", { question: item.q, ...item.out }, () =>
                          setLastAskSaved(true),
                        )
                      }
                    />
                  )}
                </div>
              ))}
            </div>
          )}
        </TabsContent>

        {/* ===== اختبار ===== */}
        <TabsContent value="quiz" className="mt-4 space-y-4">
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-36">
              <Label htmlFor="qcount" className="mb-1.5 block text-xs">عدد الأسئلة</Label>
              <Select value={quizCount} onValueChange={setQuizCount} disabled={busy === "quiz"}>
                <SelectTrigger id="qcount">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="5">5 أسئلة</SelectItem>
                  <SelectItem value="10">10 أسئلة</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="w-40">
              <Label htmlFor="qdiff" className="mb-1.5 block text-xs">الصعوبة</Label>
              <Select value={quizDifficulty} onValueChange={setQuizDifficulty} disabled={busy === "quiz"}>
                <SelectTrigger id="qdiff">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="easy">سهل</SelectItem>
                  <SelectItem value="medium">متوسط</SelectItem>
                  <SelectItem value="hard">متقدم</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button
              onClick={() => callOp("quiz", { count: Number(quizCount), difficulty: quizDifficulty }).then((json) => {
                if (json) {
                  setQuizResult(json as unknown as QuizGenResult);
                  toast({ title: "اختبارك جاهز ✓", description: `تم إنشاء وحفظ اختبار من ${json.questionCount} أسئلة` });
                  router.refresh();
                }
              })}
              disabled={busy !== null || usageToday >= dailyLimit}
            >
              {busy === "quiz" ? <Loader2 className="me-1.5 h-4 w-4 animate-spin" aria-hidden="true" /> : <ListChecks className="me-1.5 h-4 w-4" aria-hidden="true" />}
              أنشئ اختبارًا
            </Button>
            {privacyNotice}
          </div>
          {busy === "quiz" && LoadingBlock("بنجهز أسئلة من درسك…")}
          {quizResult && busy !== "quiz" && (
            <div className="rounded-xl border border-brand-teal/40 bg-success/10 p-5">
              <div className="flex items-center gap-2 text-sm font-bold text-foreground">
                <ListChecks className="h-5 w-5 text-brand-teal" aria-hidden="true" />
                {quizResult.title}
              </div>
              <p className="mt-1.5 text-xs text-muted-foreground">
                {quizResult.questionCount} أسئلة — محفوظ في اختباراتك. الإجابات الصحيحة
                محفوظة على السيرفر وستظهر لك بعد التسليم مع التفسير.
              </p>
              <Button asChild className="mt-4" size="lg">
                <Link href={`/dashboard/quizzes/${quizResult.quizId}`}>
                  ابدأ الاختبار
                  <ChevronLeft className="ms-1 h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          )}
          <p className="text-xs leading-relaxed text-muted-foreground">
            كل سؤال مبني على نص الدرس نفسه مع مقتطف من مصدره — لا أسئلة من خارجه.
          </p>
        </TabsContent>

        {/* ===== بطاقات ===== */}
        <TabsContent value="cards" className="mt-4 space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <Button
              onClick={() => callOp("flashcards", {}).then((json) => {
                if (json) {
                  setCardsResult({ count: Number(json.count) });
                  toast({ title: "بطاقاتك جاهزة ✓", description: `تم إنشاء ${json.count} بطاقات مذاكرة` });
                  router.refresh();
                }
              })}
              disabled={busy !== null || usageToday >= dailyLimit}
            >
              {busy === "flashcards" ? <Loader2 className="me-1.5 h-4 w-4 animate-spin" aria-hidden="true" /> : <Layers className="me-1.5 h-4 w-4" aria-hidden="true" />}
              أنشئ بطاقات مذاكرة
            </Button>
            {privacyNotice}
          </div>
          {busy === "flashcards" && LoadingBlock("بنجهز البطاقات…")}
          {cardsResult && busy !== "flashcards" && (
            <div className="rounded-xl border border-brand-teal/40 bg-success/10 p-5">
              <div className="flex items-center gap-2 text-sm font-bold text-foreground">
                <Layers className="h-5 w-5 text-brand-teal" aria-hidden="true" />
                {cardsResult.count} بطاقة جاهزة
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                محفوظة لهذا الدرس (استبدلت أي بطاقات سابقة). سؤال على الوجه وإجابة على
                الظهر.
              </p>
              <Button asChild className="mt-4" size="lg">
                <Link href={`/dashboard/flashcards/${lessonId}`}>
                  ابدأ المراجعة
                  <ChevronLeft className="ms-1 h-4 w-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          )}
        </TabsContent>

        {/* ===== المحفوظات ===== */}
        <TabsContent value="saved" className="mt-4 space-y-4">
          {savedOutputs.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
              <BookMarked className="mx-auto mb-2 h-6 w-6" aria-hidden="true" />
              لا مخرجات محفوظة لهذا الدرس بعد — ولّد شرحًا أو ملخصًا ثم اضغط «حفظ في الدرس».
            </div>
          ) : (
            <div className="space-y-5">
              {savedOutputs.map((out) => (
                <details key={out.id} className="rounded-xl border border-border bg-card" open={out.id === savedOutputs[0]?.id}>
                  <summary className="flex cursor-pointer flex-wrap items-center gap-2 p-4 text-sm font-semibold text-foreground">
                    <Badge variant="secondary">{TYPE_LABELS[out.outputType] ?? out.outputType}</Badge>
                    <span className="text-xs font-normal text-muted-foreground">
                      {new Date(out.createdAt).toLocaleDateString("ar-EG", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </span>
                  </summary>
                  <div className="border-t border-border p-4 sm:p-5">
                    <SavedOutputView
                      type={out.outputType}
                      content={out.content}
                      question={(out.content as { question?: string })?.question}
                    />
                  </div>
                </details>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
