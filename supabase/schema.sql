-- Schema for the lab chemical map. Run this first, then seed.sql.

create table if not exists public.locations (
  key text primary key,
  name text not null,
  description text,
  photo_file_id text,
  sort_order integer not null default 0
);

create table if not exists public.chemicals (
  id bigint generated always as identity primary key,
  location_key text not null references public.locations (key) on update cascade,
  product text not null,
  chemical_name text,
  hazard_level text not null check (hazard_level in ('Low', 'Caution', 'Hazardous')),
  what_it_is text,
  how_to_handle text,
  ppe text,
  storage text,
  amount text,
  brand text,
  catalog text,
  lot text,
  cas text,
  notes text,
  photo_file_id text,
  reviewed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists chemicals_location_key_idx on public.chemicals (location_key);

create table if not exists public.supplies (
  id bigint generated always as identity primary key,
  bench text not null,
  item text not null
);

create or replace function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists chemicals_set_updated_at on public.chemicals;
create trigger chemicals_set_updated_at before update on public.chemicals
for each row execute function public.set_updated_at();

-- Anyone with the page can read. Nobody can write through the public key; edits are made in the Supabase dashboard.
alter table public.locations enable row level security;
alter table public.chemicals enable row level security;
alter table public.supplies enable row level security;

drop policy if exists "Public read" on public.locations;
drop policy if exists "Public read" on public.chemicals;
drop policy if exists "Public read" on public.supplies;
create policy "Public read" on public.locations for select to anon, authenticated using (true);
create policy "Public read" on public.chemicals for select to anon, authenticated using (true);
create policy "Public read" on public.supplies for select to anon, authenticated using (true);

alter table public.chemicals add column if not exists reviewed boolean not null default false;
