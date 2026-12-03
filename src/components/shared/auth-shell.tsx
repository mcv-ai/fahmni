import Link from "next/link";
import { Logo } from "@/components/shared/brand";
import { ThemeToggle } from "@/components/theme/theme-toggle";

/** قالب مركزي لصفحات المصادقة */
export function AuthShell({
  title,
  subtitle,
  children,
  footer,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-grid px-4 py-10">
      {/* زر تبديل الوضع — زاوية علوية */}
      <div className="fixed top-4 end-4 z-10">
        <ThemeToggle className="bg-card/80 backdrop-blur" />
      </div>
      <div className="w-full max-w-md">
        <div className="mb-8 flex justify-center">
          <Logo />
        </div>
        <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
          <h1 className="text-xl font-bold text-foreground">{title}</h1>
          <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{subtitle}</p>
          <div className="mt-6">{children}</div>
        </div>
        {footer && <div className="mt-5 text-center text-sm text-muted-foreground">{footer}</div>}
        <p className="mt-6 text-center text-xs text-muted-foreground">
          <Link href="/" className="hover:text-foreground">الصفحة الرئيسية</Link>
          <span className="mx-2">·</span>
          <Link href="/terms" className="hover:text-foreground">الشروط</Link>
          <span className="mx-2">·</span>
          <Link href="/privacy" className="hover:text-foreground">الخصوصية</Link>
        </p>
      </div>
    </div>
  );
}
