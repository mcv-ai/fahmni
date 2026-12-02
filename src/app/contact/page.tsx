import type { Metadata } from "next";
import { Mail, MessageCircle } from "lucide-react";
import { MarketingHeader } from "@/components/layout/marketing-header";
import { MarketingFooter } from "@/components/layout/marketing-footer";
import { SUPPORT_EMAIL } from "@/lib/config";

export const metadata: Metadata = {
  title: "تواصل معنا",
};

export default function ContactPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <MarketingHeader />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-12">
        <h1 className="text-2xl font-bold text-foreground md:text-3xl">تواصل معنا</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          عندك اقتراح، أو وجدت خطأً في شرح أو سؤال؟ يسعدنا سماعك — ملاحظات الطلاب
          وأولياء الأمور هي أهم مصدر لتطوير فهّمني AI.
        </p>

        <div className="mt-8 space-y-4">
          {SUPPORT_EMAIL ? (
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="flex items-center gap-4 rounded-xl border border-border bg-card p-5 transition-colors hover:border-brand-blue/50"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary text-primary">
                <Mail className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">البريد الإلكتروني</p>
                <p className="mt-0.5 font-latin text-sm text-muted-foreground" dir="ltr">
                  {SUPPORT_EMAIL}
                </p>
              </div>
            </a>
          ) : (
            <div className="flex items-center gap-4 rounded-xl border border-dashed border-border bg-muted/40 p-5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary text-muted-foreground">
                <Mail className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">بريد الدعم</p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  سيُعلن البريد الرسمي عند الإطلاق — يحدده المالك عبر المتغير{" "}
                  <span className="font-latin text-xs">NEXT_PUBLIC_SUPPORT_EMAIL</span>.
                </p>
              </div>
            </div>
          )}
          <div className="flex items-center gap-4 rounded-xl border border-border bg-card p-5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary text-primary">
              <MessageCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">الإبلاغ عن خطأ في مخرجات AI</p>
              <p className="mt-0.5 text-sm text-muted-foreground">
                اذكر عنوان الدرس ونص الخطأ بإيجاز — يصلنا التقرير بدون أي بيانات حساسة.
              </p>
            </div>
          </div>
        </div>

        <p className="mt-8 text-xs text-muted-foreground">
          نرد على الرسائل بقدر الإمكان وبترتيب وصولها. للأسئلة المتكررة راجع قسم
          «الأسئلة الشائعة» في الصفحة الرئيسية.
        </p>
      </main>
      <MarketingFooter />
    </div>
  );
}
