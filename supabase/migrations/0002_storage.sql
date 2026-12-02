-- =====================================================================
-- فهّمني AI — ترحيل التخزين (v1) — اختياري، يُنفَّذ عند تفعيل رفع الملفات
-- ينشئ bucket خاص (غير عام) لملفات الدروس مع سياسات على مستوى المجلد
-- المسارات بصيغة: {user_id}/{lesson_id}/{filename}
-- =====================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'lesson-files',
  'lesson-files',
  false,
  10485760, -- 10 ميجابايت
  array['application/pdf', 'image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do nothing;

-- القراءة/التنزيل: مالك المجلد فقط (أول جزء من المسار = auth.uid)
create policy "lesson_files_storage_select" on storage.objects
  for select using (
    bucket_id = 'lesson-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- الرفع: داخل مجلد المستخدم فقط
create policy "lesson_files_storage_insert" on storage.objects
  for insert with check (
    bucket_id = 'lesson-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- الحذف: مالك المجلد فقط
create policy "lesson_files_storage_delete" on storage.objects
  for delete using (
    bucket_id = 'lesson-files'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ملاحظة: التنزيل يتم عبر Signed URLs من السيرفر فقط، والـ bucket خاص.
