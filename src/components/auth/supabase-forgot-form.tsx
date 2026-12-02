"use client";

import { useState } from "react";
import { Loader2, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { createClient } from "@/lib/supabase/client";
import { arabicAuthError } from "@/lib/utils/auth-errors";

export function SupabaseForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email.trim()) {
      setError("أدخل بريدك الإلكتروني");
      return;
    }
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: err } = await supabase.auth.resetPasswordForEmail(
        email.trim().toLowerCase(),
        {
          redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
        },
      );
      if (err) {
        setError(arabicAuthError(err.message));
        return;
      }
      setSent(true);
    } catch {
      setError("تعذّر إرسال الرابط — أعد المحاولة");
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div className="space-y-4 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
          <MailCheck className="h-7 w-7" aria-hidden="true" />
        </div>
        <h2 className="text-base font-semibold text-foreground">تحقق من بريدك</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          إن كان البريد مسجلًا لدينا فستصلك رسالة تحتوي رابط إعادة تعيين كلمة المرور.
          الرابط صالح لفترة محدودة — افتحه لتكمل الخطوات.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <div className="space-y-2">
        <Label htmlFor="email">البريد الإلكتروني المسجل</Label>
        <Input
          id="email"
          type="email"
          dir="ltr"
          className="text-start font-latin"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
      </div>
      <Button type="submit" className="w-full" size="lg" disabled={loading}>
        {loading && <Loader2 className="me-2 h-4 w-4 animate-spin" aria-hidden="true" />}
        {loading ? "جاري الإرسال…" : "أرسل رابط إعادة التعيين"}
      </Button>
      <p className="text-center text-xs leading-relaxed text-muted-foreground">
        ملاحظة: إرسال الرسائل يعتمد على إعدادات البريد في مشروع Supabase — في المشاريع
        الجديدة بدون ضبط SMTP تكون الرسائل محدودة (راجع SUPABASE_SETUP.md).
      </p>
    </form>
  );
}
