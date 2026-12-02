-- =====================================================================
-- فهّمني AI — ترحيل قاعدة البيانات الأساسي (v1)
-- ينفَّذ داخل محرر SQL في Supabase Dashboard أو عبر supabase CLI
-- الترتيب: هذا الملف ثم 0002_storage.sql
-- =====================================================================

-- ---------- أدوات مساعدة ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- إنشاء صف الملف الشخصي تلقائيًا عند تسجيل مستخدم جديد
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

-- ---------- الجداول ----------

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  education_stage text check (education_stage in ('primary','preparatory','secondary','other') or education_stage is null),
  grade_level text,
  favorite_subjects text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  subject text,
  grade_level text,
  content text not null check (char_length(content) > 0),
  source_type text not null default 'pasted_text',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists lessons_user_updated_idx on public.lessons (user_id, updated_at desc);
create index if not exists lessons_user_subject_idx on public.lessons (user_id, subject);

create table if not exists public.study_outputs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  output_type text not null check (output_type in ('explanation','summary','key_terms','ask')),
  content jsonb not null,
  model_id text,
  created_at timestamptz not null default now()
);
create index if not exists study_outputs_lesson_idx on public.study_outputs (user_id, lesson_id, created_at desc);

create table if not exists public.flashcards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  question text not null,
  answer text not null,
  position integer not null default 0,
  review_status text not null default 'new' check (review_status in ('new','known','review')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists flashcards_lesson_idx on public.flashcards (user_id, lesson_id, position);

create table if not exists public.quizzes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id uuid references public.lessons(id) on delete set null,
  title text not null,
  difficulty text check (difficulty in ('easy','medium','hard') or difficulty is null),
  question_count integer not null,
  created_at timestamptz not null default now()
);
create index if not exists quizzes_user_idx on public.quizzes (user_id, created_at desc);

create table if not exists public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  question_text text not null,
  choices jsonb not null check (jsonb_typeof(choices) = 'array' and jsonb_array_length(choices) = 4),
  correct_answer_index integer not null check (correct_answer_index between 0 and 3),
  explanation text,
  source_excerpt text,
  position integer not null default 0
);
create index if not exists quiz_questions_quiz_idx on public.quiz_questions (quiz_id, position);

create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  quiz_id uuid not null references public.quizzes(id) on delete cascade,
  score integer not null,
  total_questions integer not null,
  completed_at timestamptz not null default now()
);
create index if not exists quiz_attempts_user_idx on public.quiz_attempts (user_id, completed_at desc);

create table if not exists public.quiz_answers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  attempt_id uuid not null references public.quiz_attempts(id) on delete cascade,
  question_id uuid not null references public.quiz_questions(id) on delete cascade,
  selected_answer_index integer not null,
  is_correct boolean not null
);
create index if not exists quiz_answers_attempt_idx on public.quiz_answers (attempt_id);

create table if not exists public.lesson_files (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id uuid references public.lessons(id) on delete cascade,
  bucket text not null,
  object_path text not null,
  original_name text not null,
  mime_type text,
  size_bytes bigint,
  created_at timestamptz not null default now()
);

-- حصة الاستخدام اليومي للـ AI (إضافة موثقة على المخطط الأصلي)
create table if not exists public.ai_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_date text not null,
  count integer not null default 0,
  primary key (user_id, usage_date)
);

-- ---------- التريغرات ----------
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists lessons_set_updated_at on public.lessons;
create trigger lessons_set_updated_at before update on public.lessons
  for each row execute function public.set_updated_at();

drop trigger if exists flashcards_set_updated_at on public.flashcards;
create trigger flashcards_set_updated_at before update on public.flashcards
  for each row execute function public.set_updated_at();

-- ---------- دالة العداد الذرّي للـ AI ----------
create or replace function public.increment_ai_usage(
  p_user_id uuid,
  p_usage_date text,
  p_limit integer
)
returns integer
language plpgsql
security definer set search_path = public
as $$
declare
  new_count integer;
begin
  insert into public.ai_usage (user_id, usage_date, count)
  values (p_user_id, p_usage_date, 1)
  on conflict (user_id, usage_date)
  do update set count = public.ai_usage.count + 1
  returning count into new_count;

  if new_count > p_limit then
    raise exception 'AI_DAILY_LIMIT_REACHED';
  end if;

  return new_count;
end;
$$;

-- ---------- Row Level Security (إلزامي على كل الجداول) ----------
alter table public.profiles enable row level security;
alter table public.lessons enable row level security;
alter table public.study_outputs enable row level security;
alter table public.flashcards enable row level security;
alter table public.quizzes enable row level security;
alter table public.quiz_questions enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.quiz_answers enable row level security;
alter table public.lesson_files enable row level security;
alter table public.ai_usage enable row level security;

-- profiles: المستخدم يقرأ/يعدّل صفه فقط
create policy "profiles_select_own" on public.profiles
  for select using (id = auth.uid());
create policy "profiles_insert_own" on public.profiles
  for insert with check (id = auth.uid());
create policy "profiles_update_own" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());
-- لا يمكن للمستخدم ترقية نفسه إلى admin عبر التحديث
create policy "profiles_no_admin_escalation" on public.profiles
  for update using (id = auth.uid()) with check (is_admin = (select p.is_admin from public.profiles p where p.id = auth.uid()));

-- lessons: المالك فقط
create policy "lessons_select_own" on public.lessons
  for select using (user_id = auth.uid());
create policy "lessons_insert_own" on public.lessons
  for insert with check (user_id = auth.uid());
create policy "lessons_update_own" on public.lessons
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "lessons_delete_own" on public.lessons
  for delete using (user_id = auth.uid());

-- study_outputs: المالك + أن يكون الدرس مملوكًا له
create policy "study_outputs_select_own" on public.study_outputs
  for select using (user_id = auth.uid());
create policy "study_outputs_insert_own" on public.study_outputs
  for insert with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.lessons l
      where l.id = lesson_id and l.user_id = auth.uid()
    )
  );
create policy "study_outputs_delete_own" on public.study_outputs
  for delete using (user_id = auth.uid());

-- flashcards: المالك + ملكية الدرس
create policy "flashcards_select_own" on public.flashcards
  for select using (user_id = auth.uid());
create policy "flashcards_insert_own" on public.flashcards
  for insert with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.lessons l
      where l.id = lesson_id and l.user_id = auth.uid()
    )
  );
create policy "flashcards_update_own" on public.flashcards
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "flashcards_delete_own" on public.flashcards
  for delete using (user_id = auth.uid());

-- quizzes: المالك فقط
create policy "quizzes_select_own" on public.quizzes
  for select using (user_id = auth.uid());
create policy "quizzes_insert_own" on public.quizzes
  for insert with check (
    user_id = auth.uid()
    and (lesson_id is null or exists (
      select 1 from public.lessons l
      where l.id = lesson_id and l.user_id = auth.uid()
    ))
  );
create policy "quizzes_delete_own" on public.quizzes
  for delete using (user_id = auth.uid());

-- quiz_questions: المالك + ملكية الاختبار
create policy "quiz_questions_select_own" on public.quiz_questions
  for select using (user_id = auth.uid());
create policy "quiz_questions_insert_own" on public.quiz_questions
  for insert with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.quizzes q
      where q.id = quiz_id and q.user_id = auth.uid()
    )
  );
create policy "quiz_questions_delete_own" on public.quiz_questions
  for delete using (user_id = auth.uid());

-- quiz_attempts: المالك فقط
create policy "quiz_attempts_select_own" on public.quiz_attempts
  for select using (user_id = auth.uid());
create policy "quiz_attempts_insert_own" on public.quiz_attempts
  for insert with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.quizzes q
      where q.id = quiz_id and q.user_id = auth.uid()
    )
  );

-- quiz_answers: المالك + ملكية المحاولة
create policy "quiz_answers_select_own" on public.quiz_answers
  for select using (user_id = auth.uid());
create policy "quiz_answers_insert_own" on public.quiz_answers
  for insert with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.quiz_attempts a
      where a.id = attempt_id and a.user_id = auth.uid()
    )
  );

-- lesson_files: المالك فقط
create policy "lesson_files_select_own" on public.lesson_files
  for select using (user_id = auth.uid());
create policy "lesson_files_insert_own" on public.lesson_files
  for insert with check (user_id = auth.uid());
create policy "lesson_files_delete_own" on public.lesson_files
  for delete using (user_id = auth.uid());

-- ai_usage: المستخدم يقرأ عداده فقط (الزيادة عبر دالة SECURITY DEFINER)
create policy "ai_usage_select_own" on public.ai_usage
  for select using (user_id = auth.uid());
