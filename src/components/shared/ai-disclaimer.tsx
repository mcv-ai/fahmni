import { Info } from "lucide-react";
import { cn } from "@/lib/utils";

/** تنبيه لطيف بأن الذكاء الاصطناعي قد يخطئ */
export function AiDisclaimer({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex items-start gap-2 rounded-lg border border-border bg-muted/60 px-3 py-2 text-xs leading-relaxed text-muted-foreground",
        className,
      )}
      role="note"
    >
      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-amber" aria-hidden="true" />
      <span>
        الذكاء الاصطناعي قد يخطئ أحيانًا — راجع دائمًا الدرس الأصلي أو مصدرك الدراسي،
        وأخبرنا إن وجدت خطأً.
      </span>
    </div>
  );
}
