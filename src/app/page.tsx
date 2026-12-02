import Link from "next/link";
import {
  BookOpenText,
  Sparkles,
  Layers,
  ListChecks,
  TrendingUp,
  MessagesSquare,
  FileText,
  GraduationCap,
  Wand2,
  ClipboardCheck,
  ShieldCheck,
  Smartphone,
  ChevronLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { MarketingHeader } from "@/components/layout/marketing-header";
import { MarketingFooter } from "@/components/layout/marketing-footer";
import { AiDisclaimer } from "@/components/shared/ai-disclaimer";

const features = [
  {
    icon: Sparkles,
    title: "شرح مبسط",
    description:
      "حوّل أي درس تدخله إلى شرح واضح بأسلوب قريب من الطالب المصري، مع تعريف الكلمات الصعبة.",
  },
  {
    icon: FileText,
    title: "تلخيص منظم",
    description:
      "ملخص بأهم النقاط والمصطلحات مستخرج من محتوى درسك نفسه — لا إضافات من خارج الدرس.",
  },
  {
    icon: Layers,
    title: "بطاقات مذاكرة",
    description:
      "سؤال على وجه البطاقة وإجابة على الظهر — مثالية للمراجعة السريعة من الموبايل.",
  },
  {
    icon: ListChecks,
    title: "اختبارات قصيرة",
    description:
      "أسئلة اختيار من متعدد مولّدة من درسك، مع تصحيح فوري ومراجعة أخطائك وتفسير الإجابات.",
  },
  {
    icon: TrendingUp,
    title: "متابعة التقدم",
    description:
      "عدد دروسك واختباراتك ومتوسط درجاتك — أرقام حقيقية من نشاطك أنت، بلا بيانات وهمية.",
  },
  {
    icon: MessagesSquare,
    title: "اسأل عن درسك",
    description:
      "اطرح سؤالًا حرًّا على درسك واحصل على إجابة مبنية على النص، مع توضيح إن لم تكن موجودة فيه.",
  },
] as const;

const steps = [
  {
    icon: BookOpenText,
    title: "أدخل درسك",
    description: "انسخ محتوى الدرس من مذاكرتك أو كتابك والصقه، واختر المادة والصف.",
  },
  {
    icon: Wand2,
    title: "دع فهّمني يفهّمك",
    description:
      "اطلب شرحًا مبسطًا أو ملخصًا أو بطاقات أو اختبارًا — كل ذلك من محتوى درسك نفسه.",
  },
  {
    icon: ClipboardCheck,
    title: "اختبر نفسك وتابع تقدمك",
    description:
      "حل الاختبار، شاهد أخطاءك وتفسيرها، وواصل المراجعة بالبطاقات حتى تثبّت المعلومة.",
  },
] as const;

const faqs = [
  {
    q: "هل المنصة معتمدة من وزارة التربية والتعليم؟",
    a: "لا. فهّمني AI أداة مساعدة للفهم والمراجعة ولا تتبع أي جهة رسمية. كل مخرجاتها مبنية على محتوى الدرس الذي تدخله أنت، والذكاء الاصطناعي قد يخطئ، لذا راجع دائمًا مصدرك الدراسي الأصلي.",
  },
  {
    q: "هل الأسئلة والاختبارات من المنهج المصري الرسمي؟",
    a: "الأسئلة تُولَّد من نص الدرس الذي أدخلته بنفسك — أي أن كل اختبار يخص درسك تحديدًا. صفحة «الثقافة العامة» المنفصلة تجلب أسئلة عامة من Open Trivia Database وهي ليست أسئلة منهج دراسي.",
  },
  {
    q: "هل المنصة مجانية؟",
    a: "النسخة الأساسية مجانية وتعمل بحدود استخدام يومية للذكاء الاصطناعي تُعرض لك داخل التطبيق، لضمان عدم استهلاك موارد بلا ضابط. لا توجد أي مدفوعات مفعّلة في هذه النسخة.",
  },
  {
    q: "ماذا يحدث لبياناتي ودروسي؟",
    a: "دروسك ونتائجك تُحفظ في قاعدة بيانات خاصة بالمنصة ولا يطّلع عليها غيرك. عند طلبك أي ميزة ذكاء اصطناعي، يُرسل محتوى الدرس إلى خدمة التوليد لمعالجته فقط، دون أي بيانات حساب حساسة. التفاصيل الكاملة في سياسة الخصوصية.",
  },
  {
    q: "هل يعمل على الموبايل؟",
    a: "نعم — صُممت المنصة للاستخدام من الهاتف أولًا، ثم التابلت والكمبيوتر، بواجهة عربية كاملة من اليمين لليسار.",
  },
  {
    q: "كيف أحصل على أفضل نتيجة من الشرح؟",
    a: "أدخل نص الدرس كاملًا وواضحًا (يفضل 200 حرف على الأقل)، ثم اختر مستوى الشرح المناسب لك: بسيط جدًا أو متوسط أو تفصيلي. كلما كان النص أوضح كان الشرح أدق.",
  },
] as const;

function HeroPreview() {
  return (
    <div className="mx-auto w-full max-w-md space-y-4" aria-hidden="true">
      <Card className="rotate-1 shadow-lg">
        <CardContent className="space-y-3 p-5">
          <div className="flex items-center justify-between">
            <Badge variant="secondary">درسي المحفوظ</Badge>
            <span className="text-xs text-muted-foreground">الدراسات الاجتماعية</span>
          </div>
          <p className="text-sm font-semibold text-foreground">دخول الفاطميين مصر</p>
          <p className="line-clamp-3 text-xs leading-relaxed text-muted-foreground">
            …فأرسل جيشًا إلى مصر عام 358 هـ، فاستولى على الفسطاط وأسس مدينة القاهرة
            لتصبح عاصمة جديدة للدولة…
          </p>
        </CardContent>
      </Card>
      <Card className="mx-8 -rotate-1 border-brand-blue/30 bg-accent/70 shadow-md">
        <CardContent className="space-y-2 p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-accent-foreground">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            الشرح المبسّط
          </div>
          <p className="line-clamp-3 text-xs leading-relaxed text-foreground/80">
            تخيّل مصر كانت بيتًا كبيرًا اسمه الفسطاط… جاء الفاطميون وبنوا بيتًا جديدًا
            جنبه اسمه القاهرة وصار هو المركز…
          </p>
        </CardContent>
      </Card>
      <div className="flex items-center justify-between px-2">
        <div className="flex items-center gap-1.5 text-xs font-medium text-primary">
          <Layers className="h-3.5 w-3.5" aria-hidden="true" />
          بطاقات مذاكرة
        </div>
        <div className="flex items-center gap-1.5 text-xs font-medium text-brand-teal">
          <ListChecks className="h-3.5 w-3.5" aria-hidden="true" />
          اختبار قصير
        </div>
        <div className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
          <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
          متابعة تقدمك
        </div>
      </div>
    </div>
  );
}

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <MarketingHeader />

      <main className="flex-1">
        {/* ===== Hero ===== */}
        <section className="bg-grid relative overflow-hidden">
          <div className="pointer-events-none absolute inset-x-0 -top-24 h-72 bg-gradient-to-b from-accent/60 to-transparent" aria-hidden="true" />
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 md:grid-cols-2 md:py-24">
            <div className="text-center md:text-start">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
                <GraduationCap className="h-3.5 w-3.5 text-brand-blue" aria-hidden="true" />
                لطلاب المدارس في مصر — بالعربية
              </div>
              <h1 className="text-3xl font-bold leading-[1.35] text-foreground md:text-[2.6rem] md:leading-[1.3]">
                افهم درسك، راجعه، واختبر نفسك —{" "}
                <span className="text-primary">في مكان واحد</span>
              </h1>
              <p className="mt-5 text-base leading-relaxed text-muted-foreground md:text-lg">
                الصق الدرس الذي يصعب عليك، ودع فهّمني AI يشرحه لك ببساطة، ويلخّصه،
                ويحوّله إلى بطاقات مذاكرة واختبار قصير — مع حفظ تقدمك خطوة بخطوة.
              </p>
              <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row md:justify-start">
                <Button asChild size="lg" className="w-full text-base sm:w-auto">
                  <Link href="/signup">
                    ابدأ مجانًا
                    <ChevronLeft className="ms-1 h-4 w-4" aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline" className="w-full text-base sm:w-auto">
                  <a href="#features">اكتشف المميزات</a>
                </Button>
              </div>
              <AiDisclaimer className="mt-8 text-start" />
            </div>
            <div className="pb-10 md:pb-0">
              <HeroPreview />
            </div>
          </div>
        </section>

        {/* ===== Features ===== */}
        <section id="features" className="border-t border-border bg-card/60 py-16">
          <div className="mx-auto max-w-6xl px-4">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-2xl font-bold text-foreground md:text-3xl">
                كل ما تحتاجه للمذاكرة في مكان واحد
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground md:text-base">
                أدوات بسيطة ومباشرة — كل واحدة تعمل فعلًا، ومصدرها محتوى الدرس الذي
                تدخله.
              </p>
            </div>
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((f) => (
                <Card key={f.title} className="card-hover">
                  <CardContent className="p-6">
                    <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-secondary text-primary">
                      <f.icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <h3 className="text-base font-semibold text-foreground">{f.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      {f.description}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-brand-teal" aria-hidden="true" />
                بياناتك محفوظة بسياسات أمان على مستوى قاعدة البيانات
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Smartphone className="h-4 w-4 text-brand-blue" aria-hidden="true" />
                يعمل من الموبايل أولًا
              </span>
            </div>
          </div>
        </section>

        {/* ===== How it works ===== */}
        <section id="how-it-works" className="py-16">
          <div className="mx-auto max-w-6xl px-4">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-2xl font-bold text-foreground md:text-3xl">كيف يعمل؟</h2>
              <p className="mt-3 text-sm text-muted-foreground md:text-base">
                ثلاث خطوات فقط من الدرس الصعب إلى الفهم الثابت.
              </p>
            </div>
            <div className="relative mt-10 grid gap-6 md:grid-cols-3">
              {steps.map((s, i) => (
                <div key={s.title} className="relative">
                  <Card className="h-full card-hover">
                    <CardContent className="p-6">
                      <div className="mb-4 flex items-center justify-between">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                          <s.icon className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <span className="text-3xl font-bold text-border tabular">{i + 1}</span>
                      </div>
                      <h3 className="text-base font-semibold text-foreground">{s.title}</h3>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                        {s.description}
                      </p>
                    </CardContent>
                  </Card>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ===== FAQ ===== */}
        <section id="faq" className="border-t border-border bg-card/60 py-16">
          <div className="mx-auto max-w-3xl px-4">
            <div className="text-center">
              <h2 className="text-2xl font-bold text-foreground md:text-3xl">أسئلة شائعة</h2>
            </div>
            <Accordion type="single" collapsible className="mt-8">
              {faqs.map((f, i) => (
                <AccordionItem key={i} value={`item-${i}`}>
                  <AccordionTrigger className="text-start text-base font-semibold">
                    {f.q}
                  </AccordionTrigger>
                  <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                    {f.a}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>

        {/* ===== CTA ===== */}
        <section className="py-16">
          <div className="mx-auto max-w-6xl px-4">
            <div className="rounded-2xl bg-primary px-6 py-12 text-center text-primary-foreground md:px-12">
              <h2 className="text-2xl font-bold md:text-3xl">جاهز تفهم درسك النهاردة؟</h2>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-primary-foreground/85 md:text-base">
                أنشئ حسابك مجانًا، وافتح أول درس لك خلال دقيقة.
              </p>
              <Button asChild size="lg" variant="secondary" className="mt-7 text-base">
                <Link href="/signup">ابدأ مجانًا</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>

      <MarketingFooter />
    </div>
  );
}
