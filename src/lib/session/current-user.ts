import { cookies } from "next/headers";
import { getAppMode } from "@/lib/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { verifyDemoSessionToken, DEMO_SESSION_COOKIE } from "@/lib/session/demo-auth";
import { db } from "@/lib/db";
import type { SessionUser } from "@/types/domain";

/**
 * الحصول على المستخدم الحالي من الجلسة (Supabase أو المعاينة).
 * الهوية تُشتق من الجلسة على السيرفر فقط — لا نثق بأي user_id قادم من العميل.
 */
export async function getCurrentUser(): Promise<SessionUser | null> {
  const mode = getAppMode();

  if (mode === "supabase") {
    try {
      const supabase = await createServerSupabaseClient();
      const { data } = await supabase.auth.getClaims();
      const claims = data?.claims;
      if (!claims?.sub) return null;
      return {
        id: claims.sub,
        email: (claims.email as string | undefined) ?? "",
        mode: "supabase",
      };
    } catch {
      return null;
    }
  }

  if (mode === "demo") {
    try {
      const cookieStore = await cookies();
      const token = cookieStore.get(DEMO_SESSION_COOKIE)?.value;
      if (!token) return null;
      const userId = await verifyDemoSessionToken(token);
      if (!userId) return null;
      const user = await db.demoUser.findUnique({
        where: { id: userId },
        select: { id: true, email: true },
      });
      if (!user) return null;
      return { id: user.id, email: user.email, mode: "demo" };
    } catch {
      return null;
    }
  }

  return null;
}

/** نفس getCurrentUser لكن يرمي خطأ إن لم توجد جلسة (للاستخدام في المسارات المحمية) */
export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("UNAUTHORIZED");
  }
  return user;
}
