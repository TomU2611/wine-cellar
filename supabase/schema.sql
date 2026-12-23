-- Enable UUID generation
create extension if not exists "pgcrypto";

-- 1. Main Wines Table
create table if not exists public.wines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  winery text not null,
  cuvee text not null,
  vintage integer,
  style text not null check (style in ('Red', 'White', 'Rosé', 'Sparkling', 'Orange', 'Dessert')),
  region text not null default '',
  country text not null default '',
  grapes text[] not null default '{}',
  abv numeric(4,1),
  price_paid_nis numeric(10,2) not null default 0,
  retail_price_nis numeric(10,2),
  vivino_rating numeric(2,1),
  quantity integer not null default 1 check (quantity >= 0),
  serving_temp_c text not null default '',
  aeration_minutes integer not null default 0,
  aroma text[] not null default '{}',
  palate text[] not null default '{}',
  background text not null default '',
  personal_rating integer check (personal_rating between 1 and 5),
  personal_notes text not null default '',
  image_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Tasting Logs (tracks opened bottles & personal impressions)
create table if not exists public.tasting_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  wine_id uuid not null references public.wines(id) on delete cascade,
  rating integer check (rating between 1 and 5),
  notes text not null default '',
  opened_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_wines_user_qty on public.wines(user_id, quantity);
create index if not exists idx_tasting_logs_user on public.tasting_logs(user_id, opened_at desc);

-- Auto-update updated_at
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_wines_updated_at on public.wines;
create trigger trg_wines_updated_at
before update on public.wines
for each row execute function public.set_updated_at();

-- 3. Row-Level Security (RLS)
alter table public.wines enable row level security;
alter table public.tasting_logs enable row level security;

create policy "Users manage own wines"
on public.wines for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users manage own tasting logs"
on public.tasting_logs for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

-- 4. Storage Bucket for Bottle Photos
insert into storage.buckets (id, name, public)
values ('bottle-photos', 'bottle-photos', true)
on conflict (id) do nothing;

create policy "Public read bottle photos"
on storage.objects for select
using (bucket_id = 'bottle-photos');

create policy "Authenticated users upload own bottle photos"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'bottle-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "Authenticated users delete own bottle photos"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'bottle-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);