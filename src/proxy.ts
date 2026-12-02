import { NextRequest, NextResponse } from "next/server";
import { isSupabaseConfigured, isDemoMode } from "@/lib/config";
import { updateSupabaseSession } from "@/lib/supabase/proxy";
import { verifyDemoSessionToken, DEMO_SESSION_COOKIE } from "@/lib/session/demo-auth";

/**
 * Next.js 16 Proxy (بديل middleware.ts في الإصدار 16)
 * - وضع Supabase: تحديث الجلسة عبر النمط الرسمي
 * - وضع المعاينة: حماية مسارات /dashboard عبر كوكي الجلسة التجريبية
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isDashboard = pathname.startsWith("/dashboard") || pathname.startsWith("/admin");

  if (isSupabaseConfigured()) {
    // رابط استعادة كلمة المرور الساقط على جذر الموقع (?code=) —
    // عندما لا تكون قائمة التوجيهات المسموحة مضبوطة في Supabase
    // يُوجَّه الرابط إلى site_url مباشرة، فنجمع الكود هنا ونمرره لمسار الرد.
    const code = request.nextUrl.searchParams.get("code");
    if (code && pathname !== "/auth/callback") {
      const url = request.nextUrl.clone();
      url.pathname = "/auth/callback";
      url.search = `?code=${encodeURIComponent(code)}&next=/reset-password`;
      return NextResponse.redirect(url);
    }
    return updateSupabaseSession(request);
  }

  if (isDemoMode()) {
    // حماية مسارات الطالب في وضع المعاينة
    if (isDashboard) {
      const token = request.cookies.get(DEMO_SESSION_COOKIE)?.value;
      const userId = token ? await verifyDemoSessionToken(token) : null;
      if (!userId) {
        const url = request.nextUrl.clone();
        url.pathname = "/login";
        url.search = `?next=${encodeURIComponent(pathname)}`;
        return NextResponse.redirect(url);
      }
    }

    // إبعاد المستخدم المسجل في المعاينة عن صفحات الدخول
    const isAuthPage =
      pathname === "/login" || pathname === "/signup" || pathname === "/forgot-password";
    if (isAuthPage && request.method === "GET") {
      const token = request.cookies.get(DEMO_SESSION_COOKIE)?.value;
      const userId = token ? await verifyDemoSessionToken(token) : null;
      if (userId) {
        const url = request.nextUrl.clone();
        url.pathname = "/dashboard";
        url.search = "";
        return NextResponse.redirect(url);
      }
    }

    return NextResponse.next();
  }

  // وضع setup: لا حماية — الصفحات نفسها تعرض حالة "الإعداد مطلوب"
  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * كل المسارات عدا الملفات الثابتة:
     * - _next/static, _next/image, favicon, ملفات الصور
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|js|css|woff2?)$).*)",
  ],
};
