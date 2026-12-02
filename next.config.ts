import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  /**
   * تثبيت منطقة تنفيذ دوال السيرفر في فرانكفورت (fra1):
   * 1. الأقرب جغرافيًا لمصر والمنطقة العربية → أقل زمن استجابة للطلاب.
   * 2. منطقة مدعومة رسميًا من Gemini API (بعض المناطق مثل hkg1 محجوبة)،
   *    لذا يضمن هذا الإعداد نجاح توليد الشرح/الملخص/الاختبارات دائمًا.
   */
  regions: ["fra1"],
  /* config options here */
  typescript: {
    ignoreBuildErrors: true,
  },
  reactStrictMode: false,
};

export default nextConfig;
