"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { createClient } from "@/lib/supabase/client";
import { arabicAuthError } from "@/lib/utils/auth-errors";

/** تعيين كلمة مرور جديدة — يتطلب جلسة من رابط الاستعادة */
export function SupabaseResetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError("كلمة المرور قصيرة جدًا (6 أحرف على الأقل)");
      return;
    }
    if (password !== confirm) {
      setError("كلمتا المرور غير متطابقتين");
      return;
    }
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: err } = await supabase.auth.updateUser({ password });
      if (err) {
        setError(arabicAuthError(err.message));
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("تعذّر تحديث كلمة المرور — أعد المحاولة");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <div className="flex items-center gap-2 rounded-lg bg-accent/60 px-3 py-2.5 text-xs text-accent-foreground">
        <KeyRound className="h-4 w-4 shrink-0" aria-hidden="true" />
        وصلك رابط الاستعادة وتم تأكيد هويتك — اختر كلمة مرورك الجديدة.
      </div>
      <div className="space-y-2">
        <Label htmlFor="password">كلمة المرور الجديدة</Label>
        <Input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          minLength={6}
          required
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="confirm">تأكيد كلمة المرور</Label>
        <Input
          id="confirm"
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          autoComplete="new-password"
          required
        />
      </div>
      <Button type="submit" className="w-full" size="lg" disabled={loading}>
        {loading && <Loader2 className="me-2 h-4 w-4 animate-spin" aria-hidden="true" />}
        {loading ? "جاري الحفظ…" : "حفظ كلمة المرور والدخول"}
      </Button>
    </form>
  );
}
