# مخطط قاعدة البيانات — فهّمني AI (Supabase PostgreSQL)

الملف المصدر: `supabase/migrations/0001_init.sql` (+ `0002_storage.sql` اختياري).
النطاق: كل الجداول في schema `public` وتتبع `auth.users`.

## نظرة عامة

```
auth.users ──1:1── profiles
     │
     ├──1:N── lessons ──1:N── study_outputs
     │            ├──1:N── flashcards
     │            └──1:N── quizzes (lesson_id قابل للإفراغ)
     │                         ├──1:N── quiz_questions
     │                         └──1:N── quiz_attempts ──1:N── quiz_answers ──→ quiz_questions
     ├──1:N── lesson_files (بيانات Storage اختيارية)
     └──1:N── ai_usage (user_id + usage_date)
```

## الجداول

### profiles
| العمود | النوع | ملاحظات |
|---|---|---|
| id | uuid PK | → auth.users، CASCADE |
| display_name | text | الاسم الظاهر فقط |
| education_stage | text | CHECK: primary/preparatory/secondary/other |
| grade_level | text | نص حر من قائمة |
| favorite_subjects | text | JSON مصفوفة (إضافة موثقة على المخطط الأصلي) |
| is_admin | boolean | يُضبط يدويًا فقط من قاعدة البيانات |
| created_at / updated_at | timestamptz | تريغر تحديث تلقائي |

> يُنشأ الصف تلقائيًا عبر تريغر `handle_new_user` عند كل تسجيل مستخدم جديد
> (يأخذ display_name من بيانات التسجيل).

### lessons
| العمود | النوع | ملاحظات |
|---|---|---|
| id | uuid PK | gen_random_uuid() |
| user_id | uuid NOT NULL | → auth.users، CASCADE |
| title | text | 1–200 حرف |
| subject / grade_level | text | اختياري |
| content | text | نص الدرس (المصدر الوحيد للمخرجات) |
| source_type | text | افتراضي pasted_text |
| created_at / updated_at | timestamptz | |

فهارس: `(user_id, updated_at desc)` و`(user_id, subject)`.

### study_outputs
مخرجات محفوظة يطلبها المستخدم (شرح/ملخص/مصطلحات/سؤال).
`content jsonb` + `output_type CHECK in (explanation, summary, key_terms, ask)`
+ `model_id text` (نموذج التوليد للشفافية) — إضافة موثقة على المخطط الأصلي
(تخزين معرف النموذج وقت التوليد).

### flashcards
`question` + `answer` + `position` + `review_status CHECK (new/known/review)`.
إعادة التوليد تستبدل مجموعة الدرس كاملة.

### quizzes / quiz_questions
- `quizzes`: العنوان، الصعوبة (easy/medium/hard)، `question_count`، و`lesson_id`
  **ON DELETE SET NULL** (يبقى الاختبار إذا حُذف الدرس).
- `quiz_questions`: `choices jsonb` (تحقق: مصفوفة من 4) +
  `correct_answer_index CHECK 0..3` + `explanation` + `source_excerpt` + `position`.

> **أمن:** المسار الآمن للعرض لا يطلب عمود `correct_answer_index` من قاعدة
> البيانات إطلاقًا قبل التسليم (`getQuizQuestionsSafe` في طبقة البيانات)،
> والتصحيح يجري بالكامل على السيرفر.

### quiz_attempts / quiz_answers
- `quiz_attempts`: `score` + `total_questions` + `completed_at`.
- `quiz_answers`: لكل سؤال `selected_answer_index` + `is_correct` مع
  `attempt_id` و`question_id`.

### lesson_files (اختياري — Storage)
بيانات وصفية للملفات في bucket `lesson-files` الخاص: `bucket, object_path,
original_name, mime_type, size_bytes`. التنزيل عبر Signed URLs فقط.

### ai_usage (إضافة موثقة)
`PK (user_id, usage_date text)` + `count` — عداد الاستخدام اليومي للـ AI.
الزيادة ذرّية عبر دالة `increment_ai_usage(p_user_id, p_usage_date, p_limit)`
(SECTION definer) التي ترمي `AI_DAILY_LIMIT_REACHED` عند التجاوز.

## التريغرات والدوال

| الاسم | الوظيفة |
|---|---|
| `handle_new_user` | إنشاء صف profile عند INSERT في auth.users |
| `set_updated_at` | تحديث updated_at في profiles/lessons/flashcards |
| `increment_ai_usage` | عداد ذرّي للحد اليومي |

## ملخص سياسات RLS (مفعلة على كل الجداول)

| الجدول | select | insert | update | delete |
|---|---|---|---|---|
| profiles | مالكه (`id = auth.uid()`) | مالكه | مالكه + **منع ترقية is_admin ذاتيًا** | — |
| lessons | مالكه | مالكه | مالكه | مالكه |
| study_outputs | مالكه | مالكه + **ملكية الدرس** | — | مالكه |
| flashcards | مالكه | مالكه + ملكية الدرس | مالكه | مالكه |
| quizzes | مالكه | مالكه + ملكية الدرس (إن وجد) | — | مالكه |
| quiz_questions | مالكه | مالكه + ملكية الاختبار | — | مالكه |
| quiz_attempts | مالكه | مالكه + ملكية الاختبار | — | — |
| quiz_answers | مالكه | مالكه + ملكية المحاولة | — | — |
| lesson_files | مالكه | مالكه | — | مالكه |
| ai_usage | مالكه | عبر الدالة فقط (SECURITY DEFINER) | — | — |

**ملاحظتان:**
1. ملكية الدرس/الاختبار في سياسات INSERT تُفرض عبر `EXISTS (... user_id = auth.uid())`
   لضمان عدم الوصول لبيانات دروس الآخرين عبر مفاتيح أجنبية.
2. طبقة التطبيق تفرض `user_id` في كل استعلام أيضًا (دفاع مزدوج: RLS + كود السيرفر).

## اختبر العزل بنفسك
انظر القسم «اختبار RLS» في `SUPABASE_SETUP.md` (سيناريو مستخدمين A/B عبر
`set_config('request.jwt.claims', ...)`).

## وضع المعاينة المحلي
`prisma/schema.prisma` يعرّف نسخة SQLite مكافئة (Demo*) تعمل فقط عند
`DEMO_MODE=true` وبدون Supabase — لا علاقة لها بالإنتاج ولا تُنشر.
