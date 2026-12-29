-- Kullanıcıların favori şehirleri.
create table public.favorites (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  country text not null default '' check (char_length(country) <= 2),
  lat numeric(4, 2) not null check (lat between -90 and 90),
  lon numeric(5, 2) not null check (lon between -180 and 180),
  created_at timestamptz not null default now(),
  -- Aynı yer iki kez eklenemez; bu indeks user_id ile listelemeyi de hızlandırır.
  unique (user_id, lat, lon)
);

-- Satır düzeyi güvenlik: herkes yalnızca kendi favorilerini görür ve değiştirir.
alter table public.favorites enable row level security;

create policy "Kendi favorilerini gör" on public.favorites
  for select to authenticated using ((select auth.uid()) = user_id);

create policy "Kendine favori ekle" on public.favorites
  for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "Kendi favorisini sil" on public.favorites
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Misafirler tabloya hiç erişemez; üyeler satır güncelleyemez.
revoke all on public.favorites from anon, authenticated;
grant select, insert, delete on public.favorites to authenticated;
