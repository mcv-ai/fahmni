# دليل النشر — فهّمني AI (GitHub → Vercel)

الهدف: موقع عام على Vercel مربوط بمستودع GitHub ومشروع Supabase ومفتاح Gemini.

---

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
2. Framework: يُكتشف تلقائيًا (Next.js). لا تغيّر إعدادات البناء.
3. **Environment Variables** — أضِف:

| المتغير | البيئة | ملاحظة |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Production + Preview | عام |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Production + Preview | عام |
| `GEMINI_API_KEY` | Production (+ Preview اختياري) | سري — لا يظهر في الكود |
| `GEMINI_MODEL` | اختياري | `gemini-3.6-flash` افتراضيًا |
| `AI_DAILY_LIMIT` | اختياري | `10` افتراضيًا |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | اختياري | بريد صفحة التواصل |
| `TRIVIA_SECRET` | اختياري | سير عشوائي طويل لتوقيع جلسات الثقافة العامة |

> **لا تضبط `DEMO_MODE` في Vercel إطلاقًا.**

4. **Deploy** — ثم افتح رابط Preview وتحقق (القسم 4).

## 3) ربط Supabase بالنطاق الإنتاجي

في **Supabase → Authentication → URL Configuration → Redirect URLs** أضف:

```
https://<your-production-domain>/auth/callback
https://<preview-urls>…/auth/callback
http://localhost:3000/auth/callback
```

وأيضًا **Site URL** = رابط الإنتاج.

## 4) اختبارات ما بعد النشر (إلزامية قبل إعلان النجاح)

| # | الاختبار | النتيجة المتوقعة |
|---|---|---|
| 1 | فتح `/` | صفحة عربية RTL سليمة |
| 2 | `GET /api/health` | `{"ok":true,"mode":"supabase","aiProvider":"gemini"}` |
| 3 | تسجيل حساب جديد | وصول بريد التأكيد (إن كان مفعّلًا) |
| 4 | فتح رابط التأكيد | دخول إلى `/dashboard` ثم الترحيب |
| 5 | إضافة درس وحفظه | ظهوره في القائمة |
| 6 | «اشرح الدرس» | مخرج JSON منظّم يعرض في تبويب الشرح |
| 7 | توليد اختبار وحله | نتيجة + مراجعة أخطاء بتفسير |
| 8 | تسجيل الخروج → فتح `/dashboard` | إعادة توجيه إلى `/login` |
| 9 | حساب ثانٍ يفتح رابط درس الحساب الأول | 404 |
| 10 | صفحة الثقافة العامة | جولة أسئلة تعمل (احترم مهلة 5 ثوانٍ) |
| 11 | فحص مصدر صفحة الاختبار (View Source) | لا وجود لـ `correct_answer` |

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
