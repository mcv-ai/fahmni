"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ComponentProps } from "react";

/**
 * مزوّد الوضع الفاتح/الداكن — يضيف `.dark` على <html> ويحفظ الاختيار.
 * الوضع الافتراضي يتبع النظام مع إمكانية التبديل اليدوي.
 */
export function ThemeProvider({
  children,
  ...props
}: ComponentProps<typeof NextThemesProvider>) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      {...props}
    >
      {children}
    </NextThemesProvider>
  );
}
