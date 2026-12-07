create table if not exists public.brand_kits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  name text not null default 'My brand',
  colors jsonb not null default '[]'::jsonb,
  fonts jsonb not null default '[]'::jsonb,
  logo_url text,
  created_at timestamptz not null default now()
);

alter table public.brand_kits enable row level security;

create policy "Users manage their own brand kits"
  on public.brand_kits for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
