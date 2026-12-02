import type { Metadata } from "next";
import { MarketingHeader } from "@/components/layout/marketing-header";
import { MarketingFooter } from "@/components/layout/marketing-footer";

export const metadata: Metadata = {
  title: "شروط الاستخدام",
};

const sections = [
  {
    title: "طبيعة الخدمة",
    body: "فهّمني AI أداة تعليمية مساعدة تعتمد على محتوى الدروس التي تدخلها بنفسك. المخرجات (شرح، تلخيص، بطاقات، اختبارات) مولّدة آليًا وقد تحتوي أخطاءً. المنصة ليست معتمدة من وزارة التربية والتعليم أو أي جهة رسمية، ولا تُغني عن مصادرك الدراسية ومذاكرتك المنتظمة.",
  },
  {
    title: "استخدامك المسؤول",
    body: "استخدم المنصة لأغراض الدراسة الشخصية فقط. لا تشارك حسابك مع آخرين، ولا تُدخل بيانات شخصية حساسة في نصوص الدروس، ولا تحاول الوصول لبيانات غيرك أو إساءة استخدام أدوات الذكاء الاصطناعي أو تجاوز حدود الاستخدام المعلنة.",
  },
  {
    title: "حدود الاستخدام",
    body: "لضمان عدالة الاستهلاك، هناك حد يومي معلن داخل التطبيق لعمليات الذكاء الاصطناعي، وحدود معدل طلبات على الخدمات العامة. تُعرض هذه الحدود بشفافية ولا نضمن «استخدامًا غير محدود».",
  },
  {
    title: "المحتوى والمصادر",
    body: "أنت مسؤول عن حقوق استخدام النصوص التي تدخلها (مذكراتك الخاصة بك، أو محتوى تملك حق استخدامه). أسئلة صفحة الثقافة العامة مصدرها Open Trivia Database بترخيص CC BY-SA 4.0 وهي ليست محتوى من المنهج الدراسي.",
  },
  {
    title: "إخلاء المسؤولية عن النتائج الدراسية",
    body: "لا نضمن نتائج دراسية معينة. الأداة تساعدك على الفهم والمراجعة، والاعتماد النهائي في الاختبارات يبقى على مذاكرتك وفهمك أنت.",
  },
  {
    title: "تعديل الشروط",
    body: "قد نحدّث هذه الشروط عند تطوير الخدمة؛ سيظهر تاريخ آخر تحديث في هذه الصفحة. استمرارك في الاستخدام بعد التحديث يعني موافقتك على النسخة المحدثة.",
  },
];

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <MarketingHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-12">
        <h1 className="text-2xl font-bold text-foreground md:text-3xl">شروط الاستخدام</h1>
        <p className="mt-2 text-sm text-muted-foreground">آخر تحديث: عند الإطلاق الأول للمنصة.</p>
        <div className="mt-8 space-y-6">
          {sections.map((s) => (
            <section key={s.title} className="rounded-xl border border-border bg-card p-5">
              <h2 className="text-base font-semibold text-foreground">{s.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
            </section>
          ))}
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}
