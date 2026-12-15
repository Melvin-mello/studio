-- Private bucket for editor photos. Path layout: <user_id>/<project_id>/original.png
-- Each user can only touch files inside their own <user_id> folder.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'project-photos', 'project-photos', false, 26214400,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "project_photos_select_own" on storage.objects;
drop policy if exists "project_photos_insert_own" on storage.objects;
drop policy if exists "project_photos_update_own" on storage.objects;
drop policy if exists "project_photos_delete_own" on storage.objects;

create policy "project_photos_select_own"
  on storage.objects for select to authenticated
  using (bucket_id = 'project-photos'
         and (storage.foldername(name))[1] = auth.uid()::text);

create policy "project_photos_insert_own"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'project-photos'
              and (storage.foldername(name))[1] = auth.uid()::text);

create policy "project_photos_update_own"
  on storage.objects for update to authenticated
  using (bucket_id = 'project-photos'
         and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'project-photos'
              and (storage.foldername(name))[1] = auth.uid()::text);

create policy "project_photos_delete_own"
  on storage.objects for delete to authenticated
  using (bucket_id = 'project-photos'
         and (storage.foldername(name))[1] = auth.uid()::text);
