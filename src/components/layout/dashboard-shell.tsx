import Link from "next/link";
import { FlaskConical } from "lucide-react";
import { Logo } from "@/components/shared/brand";
import { SidebarNav, BottomNav } from "@/components/layout/dashboard-nav";
import { LogoutButton } from "@/components/layout/logout-button";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { isDemoMode } from "@/lib/config";

/**
 * هيكل لوحة الطالب: شريط جانبي على الشاشات الكبيرة (يمين في RTL)
 * وشريط سفلي على الموبايل، مع لافتة واضحة في وضع المعاينة.
 */
export function DashboardShell({
  displayName,
  email,
  isAdmin,
  children,
}: {
  displayName: string;
  email: string;
  isAdmin: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-background">
      {isDemoMode() && (
        <div
          className="border-b border-warning/30 bg-warning/15 px-4 py-2 text-center text-xs font-medium text-foreground"
          role="note"
        >
          <span className="mx-auto inline-flex flex-wrap items-center justify-center gap-1.5">
            <FlaskConical className="h-3.5 w-3.5 shrink-0 text-brand-amber" aria-hidden="true" />
            وضع المعاينة التجريبية — البيانات محلية ومؤقتة داخل بيئة Z.ai ولا تمثل حسابات حقيقية في Supabase
          </span>
        </div>
      )}

      <div className="flex flex-1">
        {/* الشريط الجانبي — سطح المكتب */}
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-s border-border bg-card p-4 md:flex">
          <div className="px-2 py-3">
            <Logo compact={false} href="/dashboard" />
          </div>
          <div className="mt-4 flex-1 overflow-y-auto custom-scrollbar">
            <SidebarNav />
            {isAdmin && (
              <div className="mt-4 border-t border-border pt-4">
                <Link
                  href="/admin"
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-secondary-foreground"
                >
                  <span className="text-xs">لوحة الإدارة</span>
                </Link>
              </div>
            )}
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-border pt-4">
            <div className="px-2">
              <p className="truncate text-sm font-semibold text-foreground">{displayName}</p>
              <p className="truncate font-latin text-xs text-muted-foreground" dir="ltr">
                {email}
              </p>
            </div>
            <div className="flex items-center gap-1">
              <ThemeToggle />
              <LogoutButton />
            </div>
          </div>
        </aside>

        {/* المحتوى */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* ترويسة الموبايل */}
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-card/95 px-4 backdrop-blur md:hidden">
            <Logo compact href="/dashboard" />
            <div className="flex items-center gap-1">
              <span className="max-w-[120px] truncate text-sm font-semibold text-foreground">
                {displayName}
              </span>
              <ThemeToggle />
            </div>
          </header>
          <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-28 pt-6 md:px-8 md:pb-12">
            {children}
          </main>
        </div>
      </div>

      <BottomNav />
    </div>
  );
}
