import Link from "next/link";
import { Compass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/shared/brand";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <Logo />
      <div className="mt-10 flex h-16 w-16 items-center justify-center rounded-2xl bg-secondary text-primary">
        <Compass className="h-8 w-8" aria-hidden="true" />
      </div>
      <h1 className="mt-6 text-2xl font-bold text-foreground">الصفحة غير موجودة</h1>
      <p className="mt-2 max-w-sm text-center text-sm leading-relaxed text-muted-foreground">
        يبدو أن الرابط الذي تبحث عنه غير صحيح أو تم حذف المحتوى المرتبط به.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button asChild size="lg">
          <Link href="/dashboard">لوحة الطالب</Link>
        </Button>
        <Button asChild variant="outline" size="lg">
          <Link href="/">الصفحة الرئيسية</Link>
        </Button>
      </div>
    </div>
  );
}
