"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

/**
 * زر تبديل الوضع الفاتح/الداكن — يعمل بدون وميض (mounted check)
 * ويحفظ اختيار المستخدم عبر next-themes.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  // بعد أول رندر فقط — لتجنب اختلاف الخادم/العميل
  useEffect(() => setMounted(true), []);

  const isDark = resolvedTheme === "dark";

  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={`relative ${className ?? ""}`}
      aria-label="تبديل الوضع الفاتح والداكن"
      title="تبديل المظهر"
      onClick={() => setTheme(isDark ? "light" : "dark")}
    >
      {/* الشمس في الوضع الفاتح، والقمر في الداكن — الحالة يظهرها الأيقونة */}
      <Sun
        className={`h-[1.15rem] w-[1.15rem] transition-all ${
          mounted && isDark ? "scale-0 rotate-90 opacity-0" : "scale-100 rotate-0 opacity-100"
        }`}
        aria-hidden="true"
      />
      <Moon
        className={`absolute h-[1.15rem] w-[1.15rem] transition-all ${
          mounted && isDark ? "scale-100 rotate-0 opacity-100" : "scale-0 -rotate-90 opacity-0"
        }`}
        aria-hidden="true"
      />
    </Button>
  );
}
