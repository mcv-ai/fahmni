import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * شعار فهّمني AI — تصميم الاستوديو الرسمي:
 * قوس دائري يعلوه مخ بأسلوب الدوائر الكهربية فوق كتاب مفتوح،
 * بتدرّج أزرق سماوي (#7AE2FF) على خلفية شفافة يعمل في الوضعين الفاتح والداكن.
 */
export function LogoMark({ className, size = 36 }: { className?: string; size?: number }) {
  // أبعاد المارك: 512×384 (نسبة 4:3)
  const width = Math.round(size * (512 / 384));
  return (
    <Image
      src="/logo-mark.png"
      alt=""
      width={width}
      height={size}
      priority={size >= 30}
      className={cn("shrink-0 select-none", className)}
      aria-hidden="true"
    />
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
