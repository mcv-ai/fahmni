import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans_Arabic, Cairo, Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const plexArabic = IBM_Plex_Sans_Arabic({
  variable: "--font-plex",
  weight: ["300", "400", "500", "600", "700"],
  subsets: ["arabic", "latin"],
  display: "swap",
});

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic", "latin"],
  display: "swap",
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "فهّمني AI — افهم، راجع، واختبر نفسك",
    template: "%s | فهّمني AI",
  },
  description:
    "منصة تعليمية عربية تساعد طالب المدارس في مصر على فهم دروسه، تلخيصها، وتحويلها إلى بطاقات مذاكرة واختبارات قصيرة مع متابعة تقدمه. من MCV Video Studio.",
  keywords: [
    "فهّمني",
    "Fahhemny AI",
    "مراجعة",
    "بطاقات مذاكرة",
    "اختبارات",
    "تلخيص دروس",
    "تعليم مصر",
  ],
  authors: [{ name: "MCV Video Studio — Mahmoud Madkour" }],
  applicationName: "Fahhemny AI",
};

export const viewport: Viewport = {
  themeColor: "#243B80",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <body
        className={`${plexArabic.variable} ${cairo.variable} ${inter.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
