-- Supabase Storage: buckets + policies by role
-- Requiere que exista public.profiles y la funcion public.current_role()
-- Ejecutar en SQL Editor.

insert into storage.buckets (id, name, public)
values ('task-evidence', 'task-evidence', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('class-materials', 'class-materials', true)
on conflict (id) do nothing;

-- TASK EVIDENCE
-- Ruta esperada: evidence/{assignmentId}/{auth.uid()}/{timestamp}.ext

drop policy if exists "task evidence read authenticated" on storage.objects;
create policy "task evidence read authenticated"
on storage.objects
for select
to authenticated
using (bucket_id = 'task-evidence');

drop policy if exists "task evidence upload own folder" on storage.objects;
create policy "task evidence upload own folder"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'task-evidence'
  and (storage.foldername(name))[1] = 'evidence'
  and (storage.foldername(name))[3] = auth.uid()::text
);

drop policy if exists "task evidence update own or staff" on storage.objects;
create policy "task evidence update own or staff"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'task-evidence'
  and (
    (storage.foldername(name))[3] = auth.uid()::text
    or public.current_role() in ('docente', 'admin')
  )
)
with check (
  bucket_id = 'task-evidence'
  and (
    (storage.foldername(name))[3] = auth.uid()::text
    or public.current_role() in ('docente', 'admin')
  )
);

drop policy if exists "task evidence delete own or staff" on storage.objects;
create policy "task evidence delete own or staff"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'task-evidence'
  and (
    (storage.foldername(name))[3] = auth.uid()::text
    or public.current_role() in ('docente', 'admin')
  )
);

-- CLASS MATERIALS
-- Ruta recomendada: materials/{courseId}/{filename}

drop policy if exists "class materials read authenticated" on storage.objects;
create policy "class materials read authenticated"
on storage.objects
for select
to authenticated
using (bucket_id = 'class-materials');

drop policy if exists "class materials upload staff only" on storage.objects;
create policy "class materials upload staff only"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'class-materials'
  and public.current_role() in ('docente', 'admin')
);

drop policy if exists "class materials update staff only" on storage.objects;
create policy "class materials update staff only"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'class-materials'
  and public.current_role() in ('docente', 'admin')
)
with check (
  bucket_id = 'class-materials'
  and public.current_role() in ('docente', 'admin')
);

drop policy if exists "class materials delete staff only" on storage.objects;
create policy "class materials delete staff only"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'class-materials'
  and public.current_role() in ('docente', 'admin')
);
