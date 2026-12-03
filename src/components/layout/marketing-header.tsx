import Link from "next/link";
import { Logo } from "@/components/shared/brand";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme/theme-toggle";

export function MarketingHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Logo />
        <nav className="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex" aria-label="التنقل الرئيسي">
          <a href="/#features" className="transition-colors hover:text-foreground">المميزات</a>
          <a href="/#how-it-works" className="transition-colors hover:text-foreground">كيف يعمل؟</a>
          <a href="/#faq" className="transition-colors hover:text-foreground">أسئلة شائعة</a>
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
            <Link href="/login">تسجيل الدخول</Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/signup">ابدأ مجانًا</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
