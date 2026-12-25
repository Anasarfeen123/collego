-- With five people in a band, the quarter, middle and three-quarter points are three people's own figures. A NEET rank belongs to one person, and states print names beside ranks, so everything shown is now rounded.
-- Ranks keep two figures (24,681 becomes 25,000) and percentiles keep one decimal, or two from 99 up. The number of people is rounded down to a multiple of 5, so watching it can't show when one person was added.
create function public.roughly(p numeric) returns numeric language sql immutable set search_path = '' as $$ select case when p is null or p < 100 then ceil(p / 10.0) * 10 else round(p, 1 - floor(log(p))::integer) end $$;
revoke all on function public.roughly from public, anon, authenticated;

create or replace function public.student_bands(p_exam text, p_year integer, p_shift text default '')
returns table (kind text, starts numeric, width numeric, people bigint, low numeric, middle numeric, high numeric)
language sql stable security definer set search_path = '' as $$
  with picked as (
    select 'marks' as kind, floor(marks / 10.0) * 10 as starts, 10::numeric as width, case when exam = 'main' then percentile else rank end as value, exam <> 'main' as ranks
    from public.results where status = 'ok' and exam = p_exam and year = p_year and shift = p_shift
    union all
    select 'percentile', case when percentile >= 99 then floor(percentile * 10) / 10 else floor(percentile * 2) / 2 end, case when percentile >= 99 then 0.1 else 0.5 end, rank, true
    from public.results where status = 'ok' and exam = p_exam and p_exam = 'main' and year = p_year and rank is not null
  ), found as (
    select kind, starts, width, ranks, count(*) as people, percentile_cont(array[0.25, 0.5, 0.75]) within group (order by value) as v
    from picked group by kind, starts, width, ranks having count(*) >= 5
  )
  select f.kind, f.starts, f.width, f.people / 5 * 5, n.v[1], n.v[2], n.v[3] from found f,
    lateral (select array_agg(case when f.ranks then public.roughly(x::numeric) else round(x::numeric, case when x >= 99 then 2 else 1 end) end order by i) as v from unnest(f.v) with ordinality u(x, i)) n
  order by f.kind, f.starts
$$;
