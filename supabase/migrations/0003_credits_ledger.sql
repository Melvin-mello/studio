create table if not exists public.credit_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount integer not null,
  reason text not null,
  created_at timestamptz not null default now()
);

alter table public.credit_ledger enable row level security;

create policy "Users can read their own credit history"
  on public.credit_ledger for select
  using (auth.uid() = user_id);
