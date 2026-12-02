"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import Link from "next/link";

/** إنشاء حساب — وضع المعاينة (بيانات محلية مؤقتة داخل بيئة Z.ai) */
export function DemoSignupForm() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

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
      const res = await fetch("/api/auth/demo/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          password,
          displayName: displayName.trim() || undefined,
        }),
      });
      const json = (await res.json()) as { message?: string };
      if (!res.ok) {
        setError(json.message ?? "تعذّر إنشاء الحساب");
        return;
      }
      router.push("/dashboard/onboarding");
      router.refresh();
    } catch {
      setError("تعذّر الاتصال — أعد المحاولة");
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
      <div className="space-y-2">
        <Label htmlFor="displayName">الاسم الظاهر (اختياري)</Label>
        <Input
          id="displayName"
          placeholder="مثال: أحمد"
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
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
