import Link from "next/link";
import { Logo, StudioSignature } from "@/components/shared/brand";

export function MarketingFooter() {
  return (
    <footer className="border-t border-border bg-card">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10">
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row">
          <div className="max-w-sm">
            <Logo />
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              افهم، راجع، واختبر نفسك — منصة عربية تساعدك على تحويل دروسك إلى شرح
              مبسط وملخصات وبطاقات مذاكرة واختبارات.
            </p>
          </div>
          <nav className="grid grid-cols-2 gap-x-10 gap-y-3 text-sm" aria-label="روابط التذييل">
            <Link href="/privacy" className="text-muted-foreground transition-colors hover:text-foreground">سياسة الخصوصية</Link>
            <Link href="/terms" className="text-muted-foreground transition-colors hover:text-foreground">شروط الاستخدام</Link>
            <Link href="/contact" className="text-muted-foreground transition-colors hover:text-foreground">تواصل معنا</Link>
            <Link href="/login" className="text-muted-foreground transition-colors hover:text-foreground">تسجيل الدخول</Link>
          </nav>
        </div>
        <div className="flex flex-col justify-between gap-3 border-t border-border pt-5 md:flex-row md:items-center">
          <StudioSignature />
          <p className="text-xs text-muted-foreground">
            صفحة الثقافة العامة تستخدم أسئلة من{" "}
            <span className="font-latin">Open Trivia Database</span> بترخيص{" "}
            <span className="font-latin">CC BY-SA 4.0</span>.
          </p>
        </div>
      </div>
    </footer>
  );
}
