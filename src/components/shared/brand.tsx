import Link from "next/link";
import { cn } from "@/lib/utils";

/** شعار فهّمني AI — علامة SVG + اسم */
export function LogoMark({ className, size = 36 }: { className?: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("shrink-0", className)}
      aria-hidden="true"
    >
      <rect x="2" y="2" width="60" height="60" rx="14" fill="#243B80" />
      <text
        x="30"
        y="43"
        textAnchor="middle"
        fontFamily="'IBM Plex Sans Arabic','Cairo',system-ui,sans-serif"
        fontSize="30"
        fontWeight="700"
        fill="#ffffff"
      >
        ف
      </text>
      <circle cx="47" cy="17" r="5" fill="#14B8A6" />
    </svg>
  );
}

export function Logo({
  className,
  compact = false,
  href = "/",
}: {
  className?: string;
  compact?: boolean;
  href?: string | null;
}) {
  const content = (
    <span className={cn("flex items-center gap-2.5", className)}>
      <LogoMark size={compact ? 30 : 36} />
      {!compact && (
        <span className="flex flex-col leading-tight">
          <span className="text-lg font-bold text-primary">فهّمني <span className="font-latin">AI</span></span>
          <span className="text-[10px] text-muted-foreground">MCV Video Studio</span>
        </span>
      )}
    </span>
  );
  if (href === null) return content;
  return (
    <Link href={href} aria-label="فهّمني AI — الصفحة الرئيسية">
      {content}
    </Link>
  );
}

/** توقيع الاستوديو في التذييل */
export function StudioSignature() {
  return (
    <p className="text-xs text-muted-foreground">
      <span className="font-latin font-medium text-foreground/70">Fahhemny AI</span> — من
      صنع <span className="font-latin font-medium text-foreground/70">MCV Video Studio</span>{" "}
      — Mahmoud Madkour
    </p>
  );
}
