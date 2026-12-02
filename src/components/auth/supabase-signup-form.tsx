"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { createClient } from "@/lib/supabase/client";
import { arabicAuthError } from "@/lib/utils/auth-errors";

/** إنشاء حساب — وضع Supabase الحقيقي مع تأكيد البريد إن كان مفعّلًا */
export function SupabaseSignupForm() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [awaitingConfirmation, setAwaitingConfirmation] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password || !confirm) {
      setError("أكمل جميع الحقول");
      return;
    }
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
      const { data, error: err } = await supabase.auth.signUp({
        email: email.trim().toLowerCase(),
        password,
        options: {
          data: { display_name: displayName.trim() || null },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
        },
      });
      if (err) {
        setError(arabicAuthError(err.message));
        return;
      }
      if (data.session) {
        // تأكيد البريد غير مفعّل — دخول مباشر
        router.push("/dashboard");
        router.refresh();
      } else {
        // مطلوب تأكيد البريد
        setAwaitingConfirmation(true);
      }
    } catch {
      setError("تعذّر إنشاء الحساب — أعد المحاولة");
    } finally {
      setLoading(false);
    }
  }

  if (awaitingConfirmation) {
    return (
      <div className="space-y-4 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
          <MailCheck className="h-7 w-7" aria-hidden="true" />
        </div>
        <h2 className="text-base font-semibold text-foreground">افتح بريدك الإلكتروني 📬</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          أرسلنا رابط تأكيد إلى{" "}
          <span className="font-latin font-medium text-foreground" dir="ltr">{email}</span>.
          اضغط الرابط لتفعيل حسابك ثم سجّل الدخول. إن لم تجد الرسالة افحص مجلد
          «البريد غير الهام».
        </p>
        <Button asChild variant="outline" className="w-full">
          <Link href="/login">الرجوع لتسجيل الدخول</Link>
        </Button>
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
        <Label htmlFor="displayName">الاسم الظاهر (اختياري)</Label>
        <Input
          id="displayName"
          placeholder="مثال: أحمد"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          autoComplete="name"
          maxLength={60}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="email">البريد الإلكتروني</Label>
        <Input
          id="email"
          type="email"
          dir="ltr"
          className="text-start font-latin"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          required
        />
      </div>
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label htmlFor="password">كلمة المرور</Label>
          <button
            type="button"
            onClick={() => setShowPassword((v) => !v)}
            className="text-xs text-muted-foreground hover:text-foreground"
            aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
        <Input
          id="password"
          type={showPassword ? "text" : "password"}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          minLength={6}
          required
        />
        <p className="text-xs text-muted-foreground">6 أحرف على الأقل.</p>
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
        {loading ? "جاري إنشاء الحساب…" : "إنشاء الحساب"}
      </Button>
      <p className="text-center text-xs leading-relaxed text-muted-foreground">
        بإنشائك الحساب فأنت توافق على{" "}
        <Link href="/terms" className="underline hover:text-foreground">شروط الاستخدام</Link>{" "}
        و{" "}
        <Link href="/privacy" className="underline hover:text-foreground">سياسة الخصوصية</Link>.
      </p>
    </form>
  );
}
