"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronRight,
  ChevronLeft,
  Check,
  RotateCw,
  Eye,
  Layers,
  Trash2,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { deleteFlashcardsAction } from "@/lib/actions/flashcards";
import type { Flashcard } from "@/types/domain";

/** لاعب بطاقات المذاكرة — قلب البطاقة، تنقل، وتصنيف المراجعة */
export function FlashcardPlayer({
  lessonId,
  lessonTitle,
  cards,
}: {
  lessonId: string;
  lessonTitle: string;
  cards: Flashcard[];
}) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [statuses, setStatuses] = useState<Record<string, string>>(
    Object.fromEntries(cards.map((c) => [c.id, c.reviewStatus])),
  );
  const [deleting, setDeleting] = useState(false);

  const total = cards.length;
  const card = cards[index];
  const currentStatus = card ? statuses[card.id] ?? "new" : "new";

  function go(delta: number) {
    setFlipped(false);
    setIndex((i) => Math.min(total - 1, Math.max(0, i + delta)));
  }

  async function markStatus(status: "known" | "review") {
    if (!card) return;
    setStatuses((s) => ({ ...s, [card.id]: status }));
    try {
      await fetch("/api/flashcards/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cardId: card.id, status }),
      });
    } catch {
      // حفظ غير حرج — يمكن إعادة المحاولة عند التنقل التالي
    }
    if (index < total - 1) go(1);
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await deleteFlashcardsAction(lessonId);
      router.push("/dashboard/flashcards");
      router.refresh();
    } finally {
      setDeleting(false);
    }
  }

  const knownCount = Object.values(statuses).filter((s) => s === "known").length;

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="h-5 w-5 text-primary" aria-hidden="true" />
            <h1 className="text-lg font-bold text-foreground md:text-xl">{lessonTitle}</h1>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="tabular">{total} بطاقة</Badge>
            <Badge className="gap-1 bg-brand-teal text-white">
              <Check className="h-3 w-3" aria-hidden="true" />
              <span className="tabular">أعرفها: {knownCount}</span>
            </Badge>
          </div>
        </div>
        <Progress
          value={((index + 1) / total) * 100}
          className="h-2"
          aria-label={`البطاقة ${index + 1} من ${total}`}
        />
        <p className="tabular text-xs text-muted-foreground">
          البطاقة {index + 1} من {total}
        </p>
      </div>

      {/* البطاقة */}
      <div className="flip-scene h-72 sm:h-80" onClick={() => setFlipped((f) => !f)}>
        <div
          className={cn("flip-inner cursor-pointer", flipped && "flipped")}
          role="button"
          tabIndex={0}
          aria-label={flipped ? "إجابة البطاقة — اضغط للعودة للسؤال" : "سؤال البطاقة — اضغط لعرض الإجابة"}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setFlipped((f) => !f);
            }
            if (e.key === "ArrowLeft") go(1);
            if (e.key === "ArrowRight") go(-1);
          }}
        >
          <div className="flip-face rounded-2xl border-2 border-primary/25 bg-card p-6 shadow-sm">
            <span className="absolute top-4 start-4 rounded-full bg-secondary px-2.5 py-1 text-[10px] font-bold text-secondary-foreground">
              السؤال
            </span>
            <p className="text-center text-base font-semibold leading-loose text-foreground sm:text-lg" dir="auto">
              {card?.question}
            </p>
            <span className="absolute bottom-4 flex items-center gap-1 text-[11px] text-muted-foreground">
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              اضغط لقلب البطاقة
            </span>
          </div>
          <div className="flip-face flip-face-back rounded-2xl border-2 border-brand-teal/40 bg-accent/60 p-6 shadow-sm">
            <span className="absolute top-4 start-4 rounded-full bg-accent px-2.5 py-1 text-[10px] font-bold text-accent-foreground">
              الإجابة
            </span>
            <p className="text-center text-sm leading-loose text-foreground sm:text-base" dir="auto">
              {card?.answer}
            </p>
            <span className="absolute bottom-4 start-4 text-[11px] text-muted-foreground">
              صنّفها من الأزرار أسفل
            </span>
          </div>
        </div>
      </div>

      {/* التصنيف */}
      <div className="grid grid-cols-2 gap-3">
        <Button
          variant="outline"
          size="lg"
          onClick={() => markStatus("review")}
          disabled={!card}
          className={cn(
            "h-12 text-sm font-semibold",
            currentStatus === "review" && "border-warning bg-warning/15",
          )}
        >
          <RotateCw className="me-1.5 h-4 w-4 text-brand-amber" aria-hidden="true" />
          أحتاج مراجعة
        </Button>
        <Button
          size="lg"
          onClick={() => markStatus("known")}
          disabled={!card}
          className={cn(
            "h-12 bg-brand-teal text-sm font-semibold text-white hover:bg-brand-teal/90",
            currentStatus === "known" && "opacity-70",
          )}
        >
          <Check className="me-1.5 h-4 w-4" aria-hidden="true" />
          أعرفها
        </Button>
      </div>

      {/* التنقل */}
      <div className="flex items-center justify-between">
        <Button variant="outline" size="lg" onClick={() => go(-1)} disabled={index === 0}>
          <ChevronRight className="me-1 h-4 w-4" aria-hidden="true" />
          السابقة
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            setFlipped(false);
            setIndex(0);
          }}
        >
          البداية
        </Button>
        <Button
          variant="outline"
          size="lg"
          onClick={() => go(1)}
          disabled={index === total - 1}
        >
          التالية
          <ChevronLeft className="ms-1 h-4 w-4" aria-hidden="true" />
        </Button>
      </div>

      <div className="flex justify-end border-t border-border pt-4">
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline" size="sm" className="gap-1.5 text-destructive hover:bg-destructive/10 hover:text-destructive">
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              حذف بطاقات هذا الدرس
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent dir="rtl">
            <AlertDialogHeader>
              <AlertDialogTitle>حذف البطاقات؟</AlertDialogTitle>
              <AlertDialogDescription>
                ستُحذف كل بطاقات درس «{lessonTitle}» مع حالة مراجعتها. يمكنك توليدها
                من جديد من صفحة الدرس.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="flex-row-reverse gap-2 sm:justify-start">
              <AlertDialogAction
                onClick={handleDelete}
                disabled={deleting}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                {deleting && <Loader2 className="me-2 h-4 w-4 animate-spin" aria-hidden="true" />}
                نعم، احذف
              </AlertDialogAction>
              <AlertDialogCancel disabled={deleting}>إلغاء</AlertDialogCancel>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
