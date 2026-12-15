-- Only the super admin may update profiles. Regular users cannot edit
-- their own plan or credits. Service role bypasses RLS (webhook, server code).

drop policy if exists "Users can update their own profile" on public.profiles;
drop policy if exists "Users can update own profile or super admin updates all" on public.profiles;
drop policy if exists "Super admin updates all profiles" on public.profiles;

create policy "Super admin updates all profiles"
  on public.profiles for update
  using (is_super_admin())
  with check (is_super_admin());
