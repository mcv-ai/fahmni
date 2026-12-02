# دليل النشر — فهّمني AI (GitHub → Vercel)

الهدف: موقع عام على Vercel مربوط بمستودع GitHub ومشروع Supabase ومفتاح Gemini.

---

## 0) حالة الإعداد الحالية (محدَّثة — 2026-12-03)

| المكوّن | الحالة |
|---|---|
| كود التطبيق | ✅ كامل ومختبر (E2E + فحص متصفح مباشر: تسجيل/دروس/ثقافة عامة/معالجة أخطاء AI/حماية مسارات) |
| Supabase | ✅ **مفعّل بالكامل** — مشروع `fmslfaapjtjgylrdxdtr` (eu-west-1): الترحيلان منفذان، RLS مُختبر بين مستخدمين، `mailer_autoconfirm=true` (تسجيل فوري)، `site_url=https://fahhemny-ai.vercel.app` |
| Gemini | ✅ المفتاح مضبوط محليًا + الموديل `gemini-3.8-flash` (البديل الرسمي الحالي). ملاحظة: بيئة المعاينة الداخلية محجوبة جغرافيًا عن Google — يعمل من مناطق Vercel تلقائيًا |
| GitHub | ✅ **مرفوع كاملًا** — [mcv-ai/fahmni-ai](https://github.com/mcv-ai/fahmni-ai) (خاص): الكود كامل على `main` بلا أي أسرار (`.env*` مستثنى عبر `.gitignore`) |
| Vercel | ⏳ الخطوة اليدوية الوحيدة: استيراد المستودع + متغيرات البيئة من اللوحة (القيم بالأسفل) |

**قيم متغيرات البيئة المطلوبة في Vercel** (فقط هذه — القيم موجودة أيضًا في
`.env.local` ببيئة الوكيل؛ مفتاحا Supabase تجدهما في
Supabase Dashboard → Project Settings → API):

| المتغير | القيمة |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://fmslfaapjtjgylrdxdtr.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | المفتاح Publishable/anon من لوحة Supabase |
| `GEMINI_API_KEY` | مفتاحك من Google AI Studio |
| `GEMINI_MODEL` | `gemini-3.8-flash` (اختياري — الافتراضي) |
| `AI_DAILY_LIMIT` | `10` (اختياري — الافتراضي) |

> **لا تضبط `DEMO_MODE` في Vercel إطلاقًا.**

## 1) تجهيز المستودع

ملفات المشروع جاهزة للنسخ. الالتزامات الأساسية:

- `.gitignore` يستثني `.env*` و`db/` و`dev.log` — **لن تُرفع أي أسرار**.
- `.env.example` يحوي الأسماء فقط (نسخة مرجعية).
- رسائل الالتزام موصوفة في `CHANGELOG.md`.

الخطوات (من جهازك):

```bash
# إن لم يكن لديك المستودع بعد:
mkdir fahhemny-ai && cd fahhemny-ai
# انسخ ملفات المشروع هنا (أو استخدم ZIP المرفق من بيئة الوكيل)
git init
git add .
git commit -m "feat: فهّمني AI v1 — MVP كامل"
git branch -M main
git remote add origin https://github.com/<username>/fahhemny-ai.git
git push -u origin main
```

> **فحص سريع قبل الرفع:** `git status` يجب ألا يعرض `.env.local` إطلاقًا.

## 2) الاستيراد في Vercel

1. <https://vercel.com/new> → **Import Git Repository** → اختر `fahhemny-ai`.
2. Framework: يُكتشف تلقائيًا (Next.js — يُثبّت الاعتماديات بـ `npm install` لأن
   المستودع لا يتضمن ملف قفل؛ الإصدارات ضمن النطاقات المحددة في `package.json`).
   لا تغيّر إعدادات البناء.
3. **Environment Variables** — أضِف القيم الخمس من القسم 0 أعلاه:

| المتغير | البيئة | ملاحظة |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Production + Preview | عام |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Production + Preview | عام |
| `GEMINI_API_KEY` | Production (+ Preview اختياري) | سري — لا يظهر في الكود |
| `GEMINI_MODEL` | اختياري | `gemini-3.8-flash` افتراضيًا |
| `AI_DAILY_LIMIT` | اختياري | `10` افتراضيًا |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | اختياري | بريد صفحة التواصل |
| `TRIVIA_SECRET` | اختياري | سير عشوائي طويل لتوقيع جلسات الثقافة العامة |

> **لا تضبط `DEMO_MODE` في Vercel إطلاقًا.**

4. **Deploy** — ثم افتح رابط Preview وتحقق (القسم 4).

## 3) ربط Supabase بالنطاق الإنتاجي (مُعدّ مسبقًا جزئيًا)

`site_url` مضبوط بالفعل على `https://fahhemny-ai.vercel.app`. إن غيّرت اسم
المشروع في Vercel أو استخدمت نطاقًا مخصصًا، حدّثه من
Supabase → Authentication → URL Configuration، وأضِف في **Redirect URLs**:

```
https://<your-production-domain>/auth/callback
https://*.vercel.app/auth/callback
http://localhost:3000/auth/callback
```

> حتى بدون إضافة Redirect URLs، استعادة كلمة المرور تعمل: التطبيق يعترض
> أي رابط استعادة يسقط على جذر الموقع (`?code=`) في `proxy.ts` ويوجّهه
> تلقائيًا إلى `/reset-password`.

## 4) اختبارات ما بعد النشر (إلزامية قبل إعلان النجاح)

| # | الاختبار | النتيجة المتوقعة |
|---|---|---|
| 1 | فتح `/` | صفحة عربية RTL سليمة |
| 2 | `GET /api` | `{"ok":true,"mode":"supabase","aiProvider":"gemini"}` |
| 3 | تسجيل حساب جديد | دخول مباشر إلى `/dashboard` (التسجيل فوري — autoconfirm مفعّل) ثم صفحة الترحيب |
| 4 | إضافة درس وحفظه | ظهوره في القائمة |
| 5 | «اشرح الدرس» | مخرج JSON منظّم يعرض في تبويب الشرح |
| 6 | توليد اختبار وحله | نتيجة + مراجعة أخطاء بتفسير |
| 7 | تسجيل الخروج → فتح `/dashboard` | إعادة توجيه إلى `/login` |
| 8 | حساب ثانٍ يفتح رابط درس الحساب الأول | 404 |
| 9 | صفحة الثقافة العامة | جولة أسئلة تعمل (احترم مهلة 5 ثوانٍ) |
| 10 | فحص مصدر صفحة الاختبار (View Source) | لا وجود لـ `correct_answer` |

## 5) نطاق مخصص (اختياري)

Vercel → Project → **Domains** → أضف دومينك واتبع تعليمات DNS.
ثم حدّث Redirect URLs في Supabase وقيمة `Site URL`.

## 6) حول Railway (اختياري تمامًا)

الموقع الأساسي يعمل بالكامل على Vercel. لا توجد خدمة عامل منفصلة ضرورية في هذه
النسخة، لذا **لم يُنشأ مشروع Railway** — الوظائف غير المتزامنة (مثل معالجة ملفات)
يمكن مستقبلًا أن تصبح Worker صغيرًا على Railway. أُنشئ ملف
`docs/ARCHITECTURE_NOTES.md` لمقارنة استضافة Vercel/Railway/VPS (ملاحظة: Railway
منصة استضافة مدارة وليست VPS).

## 7) بديل النشر دون Git (سريع)

من جهازك: `npm i -g vercel && vercel` داخل مجلد المشروع ثم أضف متغيرات البيئة
من لوحة Vercel. يبقى مسار Git→Vercel هو الموصى به لتحديثات مستمرة.
