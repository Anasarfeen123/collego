-- Run against an empty Postgres after the migration: see supabase/README.md. Stops at the first thing that's wrong.
\set ON_ERROR_STOP on
create function pg_temp.want(what text, ok boolean) returns void language plpgsql as $$ begin if ok is not true then raise exception 'FAILED: %', what; end if; raise notice 'ok: %', what; end $$;
create function pg_temp.person(n integer) returns uuid language sql as $$ select lpad(n::text, 32, '0')::uuid $$;
create function pg_temp.main(m integer, p numeric, r integer default null) returns jsonb language sql as $$ select jsonb_build_object('exam','main','year',2026,'session','04','shift','2026-04-06-1','marks',m,'percentile',p,'rank',r) $$;
insert into auth.users select pg_temp.person(n) from generate_series(1, 99) n;

select pg_temp.want('a normal result is saved', public.add_result(pg_temp.person(1), 'home', pg_temp.main(150, 98.1, 29000), '{}') = 'ok');
select public.add_result(pg_temp.person(1), 'home', pg_temp.main(152, 98.2, 28000), '{}');
select pg_temp.want('adding again replaces it', (select count(*) = 1 and max(marks) = 152 from public.results));
select pg_temp.want('a doubtful one is held', public.add_result(pg_temp.person(2), 'two', pg_temp.main(150, 99.99), '{odd}') = 'held');
select pg_temp.want('and stays held when changed', public.add_result(pg_temp.person(2), 'two', pg_temp.main(150, 98.1), '{}') = 'held');

select pg_temp.want('three accounts can share a network', (select bool_and(public.add_result(pg_temp.person(n), 'hostel', pg_temp.main(150, 98), '{}') = 'ok') from generate_series(10, 12) n));
select pg_temp.want('the fourth is held', public.add_result(pg_temp.person(13), 'hostel', pg_temp.main(150, 98), '{}') = 'held');
select public.add_result(pg_temp.person(20), 'solo', pg_temp.main(100 + n, 95), '{}') from generate_series(1, 10) n;
select pg_temp.want('the eleventh try in a day is refused', public.add_result(pg_temp.person(20), 'elsewhere', pg_temp.main(1, 1), '{}') = 'slow');

select pg_temp.want('four people are not enough to show a band', not exists (select 1 from public.student_bands('main', 2026, '2026-04-06-1') where kind = 'marks' and starts = 150 and people < 5));
select public.add_result(pg_temp.person(30 + n), 'n' || n, pg_temp.main(150 + n, 98 + n / 10.0, 28000), '{}') from generate_series(1, 5) n;
select pg_temp.want('bands leave out held results', (select people = (select count(*) / 5 * 5 from public.results where status = 'ok' and marks between 150 and 159) from public.student_bands('main', 2026, '2026-04-06-1') where kind = 'marks' and starts = 150));
select pg_temp.want('nobody''s exact figure is shown', not exists (select 1 from public.student_bands('main', 2026, '2026-04-06-1') b where people % 5 <> 0 or (b.kind = 'marks' and b.middle <> round(b.middle, 2)) or (b.kind = 'percentile' and b.middle <> public.roughly(b.middle))));
select pg_temp.want('ranks are rounded to two figures', public.roughly(24681) = 25000 and public.roughly(7) = 10 and public.roughly(143) = 140);

-- Now as a signed-in student, the way the page connects.
select set_config('request.jwt.claim.sub', pg_temp.person(1)::text, false);
set role authenticated;
do $$ begin
  if (select count(id) from public.results) <> 1 then raise exception 'FAILED: a student can see other results'; end if;
  begin insert into public.results (user_id, exam, year, marks, rank) values ('00000000-0000-0000-0000-000000000001', 'neet', 2026, 700, 1); raise exception 'FAILED: a student can write directly'; exception when insufficient_privilege then null; end;
  begin update public.results set status = 'ok'; raise exception 'FAILED: a student can approve'; exception when insufficient_privilege then null; end;
  begin perform why from public.results; raise exception 'FAILED: a student can see why'; exception when insufficient_privilege then null; end;
  begin perform * from public.attempts; raise exception 'FAILED: a student can see networks'; exception when insufficient_privilege then null; end;
  begin perform public.add_result('00000000-0000-0000-0000-000000000001', 'x', '{}', '{}'); raise exception 'FAILED: a student can skip the checks'; exception when insufficient_privilege then null; end;
end $$;
delete from public.results where true;
reset role;
select pg_temp.want('a student deletes only their own', (select count(*) > 5 and count(*) filter (where user_id = pg_temp.person(1)) = 0 from public.results));
set role anon;
do $$ begin
  begin perform id from public.results; raise exception 'FAILED: visitors can read results'; exception when insufficient_privilege then null; end;
  perform * from public.student_bands('main', 2026, '2026-04-06-1');
end $$;
reset role;
delete from auth.users where id = pg_temp.person(30 + 1);
select pg_temp.want('deleting an account deletes its results', not exists (select 1 from public.results where user_id = pg_temp.person(31)) and not exists (select 1 from public.attempts where user_id = pg_temp.person(31)));
-- Ranks and choices people keep in their account.
set role authenticated;
select set_config('request.jwt.claim.sub', pg_temp.person(20)::text, false);
insert into public.profiles (ranks) values ('{"vit": 1}') on conflict (user_id) do update set ranks = excluded.ranks;
insert into public.profiles (ranks) values ('{"vit": 2}') on conflict (user_id) do update set ranks = excluded.ranks;
select set_config('request.jwt.claim.sub', pg_temp.person(30 + 2)::text, false);
insert into public.profiles (ranks) values ('{"vit": 3}');
do $$ begin
  if (select string_agg(ranks->>'vit', ',') from public.profiles) <> '3' then raise exception 'FAILED: someone can see another person''s ranks'; end if;
  update public.profiles set ranks = '{"vit": 9}';
  begin insert into public.profiles (user_id, ranks) values (gen_random_uuid(), '{}'); raise exception 'FAILED: someone can write as another person'; exception when insufficient_privilege then null; end;
  begin update public.profiles set ranks = jsonb_build_object('x', repeat('x', 70000)); raise exception 'FAILED: there is no size limit'; exception when check_violation then null; end;
  begin update public.profiles set ranks = '[]'; raise exception 'FAILED: any shape is allowed'; exception when check_violation then null; end;
end $$;
reset role;
select pg_temp.want('saving again replaces only your own ranks', (select ranks->>'vit' from public.profiles where user_id = pg_temp.person(20)) = '2');
set role anon;
do $$ begin perform ranks from public.profiles; raise exception 'FAILED: visitors can read ranks'; exception when insufficient_privilege then null; end $$;
reset role;
delete from auth.users where id = pg_temp.person(20);
select pg_temp.want('deleting an account deletes its ranks', not exists (select 1 from public.profiles where user_id = pg_temp.person(20)));
\echo all passed
