-- The privacy page says network codes are kept for up to a week. add_result clears old ones, but only when someone adds a result, so this does it every hour.
-- pg_cron comes with Supabase. Plain Postgres, which the tests use, doesn't have it, so there this only makes the function.
create function public.forget_networks() returns void language sql security definer set search_path = '' as $$ delete from public.attempts where at < now() - interval '7 days' $$;
revoke all on function public.forget_networks from public, anon, authenticated;
do $$ begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('forget-networks', '17 * * * *', 'select public.forget_networks()');
  end if;
end $$;
