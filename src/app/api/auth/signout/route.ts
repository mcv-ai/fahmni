import { NextResponse } from "next/server";
import { getAppMode } from "@/lib/config";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { clearDemoSessionCookie } from "@/lib/session/demo-auth";

/** تسجيل خروج موحد: Supabase أو المعاينة */
export async function POST() {
  const mode = getAppMode();
  if (mode === "supabase") {
    try {
      const supabase = await createServerSupabaseClient();
      await supabase.auth.signOut();
    } catch {
      // تجاهل — الكوكيز ستنتهي عمومًا
    }
  } else {
    await clearDemoSessionCookie();
  }
  return NextResponse.json({ ok: true });
}
