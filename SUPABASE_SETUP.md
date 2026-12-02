# دليل إعداد Supabase — فهّمني AI

اتبع الخطوات بالترتيب. الزمن المتوقع: 10–15 دقيقة.

---

## 1) إنشاء المشروع

1. أنشئ حسابًا على <https://supabase.com> ثم **New project**.
2. اختر اسمًا (مثل `fahhemny-ai`) وكلمة مرور قوية لقاعدة البيانات ومنطقة قريبة (مثل Frankfurt).
3. انتظر جاهزية المشروع.

## 2) تنفيذ الترحيلات (الجداول + RLS)

افتح **SQL Editor** داخل المشروع والصق محتوى الملفات **بالترتيب** ثم Execute لكل واحد:

| الترتيب | الملف | ماذا ينشئ |
|---|---|---|
| 1 | `supabase/migrations/0001_init.sql` | كل الجداول + الفهارس + التريغرات + دوال العداد + **كل سياسات RLS** |
| 2 | `supabase/migrations/0002_storage.sql` | bucket خاص `lesson-files` + سياساته (اختياري — للرفع المستقبلي) |

> بديل CLI (لمستخدمي الطرفية):
> `supabase db push` أو تنفيذ الملفات عبر `supabase sql --file ...`

## 3) الحصول على متغيرات البيئة

من **Project Settings → API**:

| المتغير | القيمة |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL (مثل `https://xxxx.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | المفتاح Publishable/Anon |

> **لا** تستخدم مفتاح `service_role` في التطبيق إطلاقًا — المفتاح العام + RLS كافيان.
> المفتاح العام ليس سرًا لكنه ليس بديلًا عن RLS (وهي مفعّلة في الترحيل).

ضع القيم في `.env.local` محليًا وفي **Vercel → Environment Variables** للإنتاج،
ثم أعد تشغيل التطبيق — سيتحول تلقائيًا من وضع المعاينة إلى الوضع الحقيقي.

## 4) إعداد المصادقة (Auth)

### عناوين إعادة التوجيه (Redirect URLs)
من **Authentication → URL Configuration**:

| البيئة | URL |
|---|---|
| محلي | `http://localhost:3000/auth/callback` |
| معاينة Vercel | `https://<preview-url>/auth/callback` |
| الإنتاج | `https://<your-domain>/auth/callback` |

> **ضع دومينك الفعلي** — لا تترك مثالًا. أضف الثلاثة جميعًا أثناء التطوير.

### تأكيد البريد
- **Email Provider** مفعّل افتراضيًا (مرسل تجريبي محدود: ~رسالتان/ساعة).
- لاختبار سريع يمكنك مؤقتًا تعطيل **Confirm email** من
  *Authentication → Providers → Email* ثم إعادة تفعيله قبل الإطلاق.
- للإنتاج الفعلي اربط SMTP خاصًا (Resend / Postmark / ...) من
  *Authentication → Email Templates → SMTP Settings* — الرسائل الافتراضية للتطوير فقط.

### تدفق استعادة كلمة المرور
يعمل عبر `/forgot-password` → بريد → `/auth/callback?next=/reset-password` →
صفحة كلمة مرور جديدة. جرّبه بعد ربط SMTP.

## 5) Storage (اختياري — ميزة الرفع مستقبلية)

الترحيل `0002_storage.sql` ينشئ bucket **خاصًا** (`lesson-files`) بمسارات
`{user_id}/{lesson_id}/{filename}` وسياسات تتحقق أن أول مجلد = `auth.uid()`.
التنزيل عبر Signed URLs من السيرفر فقط. ميزة رفع الملفات نفسها غير مفعلة في
واجهة هذه النسخة (موثقة كخطوة تالية) — تهيئة الـ bucket الآن اختيارية.

## 6) إنشاء أول مسؤول (اختياري)

لوحة `/admin` تُمنح **يدويًا فقط** من محرر SQL:

```sql
update public.profiles set is_admin = true where id = '<user-uuid>';
```

لا يوجد أي مسار من الواجهة أو الـ API يمنح الدور، وسياسة
`profiles_no_admin_escalation` تمنع الترقية الذاتية.

## 7) قائمة فحص ما بعد الإعداد

- [ ] فتح التطبيق والتسجيل بحساب جديد — يصل بريد التأكيد (إن كان مفعّلًا)
- [ ] الضغط على رابط التأكيد يعيدني مسجّلًا إلى `/dashboard`
- [ ] إضافة درس → يظهر في `/dashboard/lessons`
- [ ] توليد اختبار من الدرس → حله → ظهور النتيجة ومراجعة الأخطاء
- [ ] حساب ثانٍ لا يرى دروس الحساب الأول (اختبار العزل)
- [ ] فتح Supabase → Table Editor والتحقق أن صفوف `lessons` تحمل `user_id` الصحيح

## اختبار RLS (عزل المستخدمين) من SQL Editor

```sql
-- 1) أنشئ مستخدمين A وB من الواجهة أولًا، ثم:
select id, email from auth.users;

-- 2) جلسة باسم A (استبدل المعرف):
--    نفّذ من التطبيق كمستخدم A ثم جرب من SQL:
begin;
select set_config('request.jwt.claims',
  json_build_object('sub', '<uuid-of-A>', 'role', 'authenticated')::text, true);
select count(*) from public.lessons;          -- يرى دروس A فقط
select count(*) from public.lessons where user_id = '<uuid-of-B>'; -- 0
rollback;
```

## حل مشكلات شائعة

| المشكلة | الحل |
|---|---|
| «Invalid API key» | تأكد من نسخ المفتاح كاملًا وأن المشروع لم يتوقف |
| رسائل البريد لا تصل | المرسل الافتراضي محدود — اربط SMTP أو عطّل Confirm email مؤقتًا |
| تسجيل خروج عشوائي | تأكد أن `proxy.ts` موجود وأنك لم تحذف نداء `getClaims()` منه |
| صفحة callback ترجع خطأ | تحقق من Redirect URLs أعلاه ومن عدم انتهاء صلاحية الرابط |
