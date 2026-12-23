-- Each person's own ranks and saved choices, so they follow them to another device. Nobody else can read them, and they're never counted in the figures students see.

create table public.profiles (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  ranks jsonb not null check (jsonb_typeof(ranks) = 'object' and length(ranks::text) <= 60000),
  changed_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
revoke all on public.profiles from public, anon, authenticated;
-- user_id fills itself in from the sign-in, so the page never sends it.
grant select, delete on public.profiles to authenticated;
grant insert (ranks), update (ranks) on public.profiles to authenticated;
create policy "your own" on public.profiles for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
grant all on public.profiles to service_role;

create function public.touch_profile() returns trigger language plpgsql set search_path = '' as $$ begin new.changed_at := now(); return new; end $$;
create trigger touch before update on public.profiles for each row execute function public.touch_profile();
