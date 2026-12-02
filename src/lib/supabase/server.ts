import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from "@/lib/config";

/**
 * عميل Supabase للسيرفر (Server Components / Server Actions / Route Handlers).
 * يتبع النمط الرسمي الحالي لـ @supabase/ssr مع getAll/setAll.
 */
export async function createServerSupabaseClient() {
  const cookieStore = await cookies();

  return createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // استدعاء set من Server Component يفشل بشكل متوقع —
          // تحديث الجلسة والكوكيز يتم في proxy.ts وليس هنا.
        }
      },
    },
  });
}
