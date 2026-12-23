-- Results that students add. Nobody can write to these tables from the page: the `results` function checks each one and then calls add_result.

create table public.results (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  exam text not null check (exam in ('main', 'advanced', 'neet')),
  year smallint not null check (year between 2000 and 2100),
  session text not null default '',
  shift text not null default '',
  marks smallint not null check (marks between 0 and 720),
  percentile numeric(10, 7) check (percentile between 0 and 100),
  rank integer check (rank between 1 and 2500000),
  status text not null default 'ok' check (status in ('ok', 'held', 'refused')),
  why text[] not null default '{}',
  added_at timestamptz not null default now(),
  changed_at timestamptz not null default now(),
  check (case when exam = 'main' then percentile is not null and shift <> '' and session in ('01', '04') else rank is not null and shift = '' and session = '' end),
  -- One result per person for each exam sitting. Adding again replaces it.
  unique (user_id, exam, year, session)
);
create index on public.results (exam, year, shift) where status = 'ok';

-- Who tried, and from which network, for a week. `network` is a keyed hash, so an address can't be read back from it.
create table public.attempts (
  user_id uuid not null references auth.users on delete cascade,
  network text not null,
  at timestamptz not null default now()
);
create index on public.attempts (network, at);
create index on public.attempts (user_id, at);

alter table public.results enable row level security;
alter table public.attempts enable row level security;
revoke all on public.results, public.attempts from public, anon, authenticated;
grant select (id, exam, year, session, shift, marks, percentile, rank, status, changed_at), delete on public.results to authenticated;
create policy "see your own" on public.results for select to authenticated using (user_id = auth.uid());
create policy "delete your own" on public.results for delete to authenticated using (user_id = auth.uid());
grant all on public.results, public.attempts to service_role;

-- Saves one checked result. Gives 'ok', 'held' (a person looks first) or 'slow' (too many tries).
create function public.add_result(p_user uuid, p_network text, p_entry jsonb, p_hold text[]) returns text
language plpgsql security definer set search_path = '' as $$
declare
  hold text[] := coalesce(p_hold, '{}');
  result text;
begin
  -- Two requests at once from one network or person wait for each other, so neither can slip past a limit.
  perform pg_advisory_xact_lock(hashtextextended('n' || p_network, 0));
  perform pg_advisory_xact_lock(hashtextextended('u' || p_user::text, 0));
  delete from public.attempts where at < now() - interval '7 days';
  if (select count(*) from public.attempts where user_id = p_user and at > now() - interval '1 day') >= 10
    or (select count(*) from public.attempts where network = p_network and at > now() - interval '1 hour') >= 40 then
    return 'slow';
  end if;
  insert into public.attempts (user_id, network) values (p_user, p_network);
  -- Hostels, coaching centres and mobile networks share an address, so a fourth account isn't refused. It waits for a person to look.
  if (select count(distinct user_id) from public.attempts where network = p_network and user_id <> p_user) >= 3 then
    hold := hold || 'many accounts on one network'::text;
  end if;
  insert into public.results as r (user_id, exam, year, session, shift, marks, percentile, rank, status, why)
  values (p_user, p_entry->>'exam', (p_entry->>'year')::smallint, p_entry->>'session', p_entry->>'shift', (p_entry->>'marks')::smallint,
    (p_entry->>'percentile')::numeric, (p_entry->>'rank')::integer, case when cardinality(hold) > 0 then 'held' else 'ok' end, hold)
  on conflict (user_id, exam, year, session) do update set
    shift = excluded.shift, marks = excluded.marks, percentile = excluded.percentile, rank = excluded.rank, changed_at = now(),
    -- Something a person refused, or is still looking at, can't be cleared by sending it again.
    status = case when r.status in ('held', 'refused') then 'held' else excluded.status end,
    why = case when r.status in ('held', 'refused') then (select array_agg(distinct w) from unnest(r.why || excluded.why || 'changed after being held'::text) w) else excluded.why end
  returning status into result;
  return result;
end $$;
revoke all on function public.add_result from public, anon, authenticated;
grant execute on function public.add_result to service_role;

-- What students said, in fixed bands. A band only shows with 5 people in it, so nobody's own result can be picked out.
-- by_marks: 10 marks wide, giving the percentile for JEE Main and the rank for the others. by_percentile: JEE Main ranks.
create function public.student_bands(p_exam text, p_year integer, p_shift text default '')
returns table (kind text, starts numeric, width numeric, people bigint, low numeric, middle numeric, high numeric)
language sql stable security definer set search_path = '' as $$
  with picked as (
    select 'marks' as kind, floor(marks / 10.0) * 10 as starts, 10::numeric as width, case when exam = 'main' then percentile else rank end as value
    from public.results where status = 'ok' and exam = p_exam and year = p_year and shift = p_shift
    union all
    select 'percentile', case when percentile >= 99 then floor(percentile * 10) / 10 else floor(percentile * 2) / 2 end, case when percentile >= 99 then 0.1 else 0.5 end, rank
    from public.results where status = 'ok' and exam = p_exam and p_exam = 'main' and year = p_year and rank is not null
  )
  select kind, starts, width, count(*), percentile_cont(0.25) within group (order by value)::numeric, percentile_cont(0.5) within group (order by value)::numeric, percentile_cont(0.75) within group (order by value)::numeric
  from picked group by kind, starts, width having count(*) >= 5 order by kind, starts
$$;
revoke all on function public.student_bands from public;
grant execute on function public.student_bands to anon, authenticated, service_role;
