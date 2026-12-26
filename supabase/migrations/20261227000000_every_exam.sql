-- Results for every exam, not just three, and for a new year as soon as its exam is over. Each exam keeps only what its scorecard shows:
-- KCET also has Class 12 marks, MHT CET has a percentile and no marks, and VITEEE has the seat someone got, because VIT publishes no cutoffs.
alter table public.results
  drop constraint results_exam_check, drop constraint results_marks_check, drop constraint results_check,
  alter column marks drop not null, alter column marks type numeric(7, 4),
  add column board smallint check (board between 0 and 300),
  add column campus text not null default '' check (campus in ('', 'Vellore', 'Chennai', 'Amaravati', 'Bhopal')),
  add column branch text not null default '' check (length(branch) <= 80),
  add column category smallint check (category between 1 and 5),
  add constraint results_exam_check check (exam in ('main', 'advanced', 'neet', 'kcet', 'comedk', 'vit', 'mht', 'tnea', 'keam', 'wbjee')),
  add constraint results_marks_check check (marks between -200 and 720),
  add constraint results_shape_check check (
    case when exam = 'main' then percentile is not null and marks is not null and shift <> '' and session in ('01', '04')
    else rank is not null and shift = '' and session = '' and (marks is null) = (exam in ('vit', 'mht')) and (percentile is not null) = (exam = 'mht') end
    and (board is not null) = (exam = 'kcet') and (category is not null and campus <> '' and branch <> '') = (exam = 'vit') and (exam = 'vit' or (category is null and campus = '' and branch = '')));
grant select (board, campus, branch, category) on public.results to authenticated;

create or replace function public.add_result(p_user uuid, p_network text, p_entry jsonb, p_hold text[]) returns text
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
  -- Exams give each rank to one person, so the same rank from a second account is one person twice, or a made-up number.
  if (p_entry->>'rank') is not null and exists (select 1 from public.results where user_id <> p_user and exam = p_entry->>'exam' and year = (p_entry->>'year')::smallint and rank = (p_entry->>'rank')::integer) then
    hold := hold || 'someone else gave the same rank'::text;
  end if;
  insert into public.results as r (user_id, exam, year, session, shift, marks, board, percentile, rank, campus, branch, category, status, why)
  values (p_user, p_entry->>'exam', (p_entry->>'year')::smallint, coalesce(p_entry->>'session', ''), coalesce(p_entry->>'shift', ''), (p_entry->>'marks')::numeric, (p_entry->>'board')::smallint,
    (p_entry->>'percentile')::numeric, (p_entry->>'rank')::integer, coalesce(p_entry->>'campus', ''), coalesce(p_entry->>'branch', ''), (p_entry->>'category')::smallint, case when cardinality(hold) > 0 then 'held' else 'ok' end, hold)
  on conflict (user_id, exam, year, session) do update set
    shift = excluded.shift, marks = excluded.marks, board = excluded.board, percentile = excluded.percentile, rank = excluded.rank, campus = excluded.campus, branch = excluded.branch, category = excluded.category, changed_at = now(),
    -- Something a person refused, or is still looking at, can't be cleared by sending it again.
    status = case when r.status in ('held', 'refused') then 'held' else excluded.status end,
    why = case when r.status in ('held', 'refused') then (select array_agg(distinct w) from unnest(r.why || excluded.why || 'changed after being held'::text) w) else excluded.why end
  returning status into result;
  return result;
end $$;

-- The same rules as before for what's shown: 5 people or more, and everything rounded. Bands are narrower where a mark is worth more.
-- KCET goes by its combined score out of 100, half from the exam and half from Class 12.
create or replace function public.student_bands(p_exam text, p_year integer, p_shift text default '')
returns table (kind text, starts numeric, width numeric, people bigint, low numeric, middle numeric, high numeric)
language sql stable security definer set search_path = '' as $$
  with mine as (
    select r.*, case when exam = 'kcet' then marks / 180 * 50 + board / 300.0 * 50 else marks end as score, case exam when 'kcet' then 5 when 'tnea' then 5 when 'keam' then 25 else 10 end::numeric as step
    from public.results r where status = 'ok' and exam = p_exam and year = p_year
  ), picked as (
    select 'marks' as kind, floor(score / step) * step as starts, step as width, case when exam = 'main' then percentile else rank end as value, exam <> 'main' as ranks
    from mine where score is not null and shift = p_shift
    union all
    select 'percentile', case when percentile >= 99 then floor(percentile * 10) / 10 else floor(percentile * 2) / 2 end, case when percentile >= 99 then 0.1 else 0.5 end, rank, true
    from mine where percentile is not null and rank is not null
  ), found as (
    select kind, starts, width, ranks, count(*) as people, percentile_cont(array[0.25, 0.5, 0.75]) within group (order by value) as v
    from picked group by kind, starts, width, ranks having count(*) >= 5
  )
  select f.kind, f.starts, f.width, f.people / 5 * 5, n.v[1], n.v[2], n.v[3] from found f,
    lateral (select array_agg(case when f.ranks then public.roughly(x::numeric) else round(x::numeric, case when x >= 99 then 2 else 1 end) end order by i) as v from unnest(f.v) with ordinality u(x, i)) n
  order by f.kind, f.starts
$$;

-- VITEEE: the middle and highest ranks that got each branch, once 5 people say so.
create function public.vit_seats(p_year integer) returns table (campus text, branch text, category smallint, people bigint, middle numeric, high numeric)
language sql stable security definer set search_path = '' as $$
  select campus, branch, category, count(*) / 5 * 5, public.roughly(percentile_cont(0.5) within group (order by rank)::numeric), public.roughly(percentile_cont(0.9) within group (order by rank)::numeric)
  from public.results where status = 'ok' and exam = 'vit' and year = p_year group by campus, branch, category having count(*) >= 5 order by 1, 2, 3
$$;
revoke all on function public.vit_seats from public;
grant execute on function public.vit_seats to anon, authenticated, service_role;
