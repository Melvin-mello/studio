create table if not exists public.batch_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'queued',
  total_files integer not null default 0,
  done_files integer not null default 0,
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.batch_jobs enable row level security;

create policy "Users manage their own batch jobs"
  on public.batch_jobs for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
