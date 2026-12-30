-- Migración: Soporte limpio para datos parciales / no disponibles sin inventar cifras.
--
-- 1. public.standings: permite que won, drawn, lost, goals_for y goals_against sean NULL
--    cuando la tabla oficial publicada por una liga solo entrega PJ, Pts y DG.
-- 2. public.standings_baselines: permite saldos resumen (sin desglose G/E/P/GF/GC) con
--    goal_difference explícito y ajustes oficiales de liga.
-- 3. public.matches: permite scheduled_at NULL (cuando no existe fecha/hora verificada)
--    y home_score/away_score NULL (cuando un partido jugado o pendiente no tiene marcador publicado).
-- 4. public.recalculate_season_standings: preserva el modo resumen cuando existe un saldo sin
--    desglose y omite del cálculo partidos sin marcador numérico.

-- ---------------------------------------------------------------------------
-- 1. public.standings: desglose nullable con constraints consistentes
-- ---------------------------------------------------------------------------
alter table public.standings
  alter column won drop not null,
  alter column drawn drop not null,
  alter column lost drop not null,
  alter column goals_for drop not null,
  alter column goals_against drop not null;

do $$
declare
  v_con record;
begin
  for v_con in
    select conname
    from pg_constraint
    where conrelid = 'public.standings'::regclass
      and contype = 'c'
      and (
        pg_get_constraintdef(oid) ilike '%won + drawn + lost%'
        or pg_get_constraintdef(oid) ilike '%goals_for - goals_against%'
      )
  loop
    execute format('alter table public.standings drop constraint if exists %I', v_con.conname);
  end loop;
end $$;

alter table public.standings
  drop constraint if exists standings_wdl_consistency,
  drop constraint if exists standings_goals_consistency;

alter table public.standings
  add constraint standings_wdl_consistency check (
    (won is null and drawn is null and lost is null)
    or (
      won is not null
      and drawn is not null
      and lost is not null
      and played = won + drawn + lost
    )
  ),
  add constraint standings_goals_consistency check (
    (goals_for is null and goals_against is null)
    or (
      goals_for is not null
      and goals_against is not null
      and goal_difference = goals_for - goals_against
    )
  );

-- ---------------------------------------------------------------------------
-- 2. public.standings_baselines: soporte para saldos resumen (sin G/E/P/GF/GC)
-- ---------------------------------------------------------------------------
alter table public.standings_baselines
  add column if not exists goal_difference int;

alter table public.standings_baselines
  alter column won drop not null,
  alter column drawn drop not null,
  alter column lost drop not null,
  alter column goals_for drop not null,
  alter column goals_against drop not null;

do $$
declare
  v_con record;
begin
  for v_con in
    select conname
    from pg_constraint
    where conrelid = 'public.standings_baselines'::regclass
      and contype = 'c'
      and (
        pg_get_constraintdef(oid) ilike '%won + drawn + lost%'
        or pg_get_constraintdef(oid) ilike '%played >= 0%'
        or pg_get_constraintdef(oid) ilike '%points >= 0%'
      )
  loop
    execute format('alter table public.standings_baselines drop constraint if exists %I', v_con.conname);
  end loop;
end $$;

alter table public.standings_baselines
  drop constraint if exists standings_baselines_mode_consistency;

alter table public.standings_baselines
  add constraint standings_baselines_mode_consistency check (
    (
      won is not null
      and drawn is not null
      and lost is not null
      and goals_for is not null
      and goals_against is not null
      and goal_difference is null
      and played = won + drawn + lost
    )
    or (
      won is null
      and drawn is null
      and lost is null
      and goals_for is null
      and goals_against is null
      and goal_difference is not null
    )
  );

-- ---------------------------------------------------------------------------
-- 3. public.matches: scheduled_at y marcadores nullable cuando no son accesibles
-- ---------------------------------------------------------------------------
alter table public.matches
  alter column scheduled_at drop not null,
  alter column home_score drop not null,
  alter column away_score drop not null;

alter table public.matches
  drop constraint if exists matches_score_pair_consistency;

alter table public.matches
  add constraint matches_score_pair_consistency check (
    (home_score is null and away_score is null)
    or (
      home_score is not null
      and away_score is not null
      and home_score >= 0
      and away_score >= 0
    )
  );

-- ---------------------------------------------------------------------------
-- 4. public.recalculate_season_standings: compatible con saldos resumen y NULLs
-- ---------------------------------------------------------------------------
create or replace function public.recalculate_season_standings(p_season_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_league_id uuid;
  v_updated_count int := 0;
begin
  select league_id into v_league_id
  from public.seasons
  where id = p_season_id;

  if v_league_id is null then
    return jsonb_build_object('success', false, 'error', 'Season not found');
  end if;

  with season_teams as (
    select id as team_id
    from public.teams
    where league_id = v_league_id
      and status <> 'archived'
  ),
  match_records as (
    select
      home_team_id,
      away_team_id,
      home_score,
      away_score
    from public.matches
    where season_id = p_season_id
      and status = 'completed'
      and stage = 'regular_season'
      and home_score is not null
      and away_score is not null
  ),
  team_stats as (
    select
      st.team_id,
      count(m.home_team_id) filter (where m.home_team_id = st.team_id or m.away_team_id = st.team_id) as played,
      count(*) filter (
        where (m.home_team_id = st.team_id and m.home_score > m.away_score)
           or (m.away_team_id = st.team_id and m.away_score > m.home_score)
      ) as won,
      count(*) filter (
        where (m.home_team_id = st.team_id or m.away_team_id = st.team_id)
          and m.home_score = m.away_score
      ) as drawn,
      count(*) filter (
        where (m.home_team_id = st.team_id and m.home_score < m.away_score)
           or (m.away_team_id = st.team_id and m.away_score < m.home_score)
      ) as lost,
      coalesce(sum(case when m.home_team_id = st.team_id then m.home_score when m.away_team_id = st.team_id then m.away_score else 0 end), 0) as goals_for,
      coalesce(sum(case when m.home_team_id = st.team_id then m.away_score when m.away_team_id = st.team_id then m.home_score else 0 end), 0) as goals_against
    from season_teams st
    left join match_records m on m.home_team_id = st.team_id or m.away_team_id = st.team_id
    group by st.team_id
  )
  insert into public.standings (
    league_id,
    season_id,
    team_id,
    played,
    won,
    drawn,
    lost,
    goals_for,
    goals_against,
    goal_difference,
    points,
    updated_at
  )
  select
    v_league_id,
    p_season_id,
    ts.team_id,
    greatest(0, (ts.played + coalesce(b.played, 0))::int),
    case when b.team_id is not null and b.won is null then null else (ts.won + coalesce(b.won, 0))::int end,
    case when b.team_id is not null and b.won is null then null else (ts.drawn + coalesce(b.drawn, 0))::int end,
    case when b.team_id is not null and b.won is null then null else (ts.lost + coalesce(b.lost, 0))::int end,
    case when b.team_id is not null and b.won is null then null else (ts.goals_for + coalesce(b.goals_for, 0))::int end,
    case when b.team_id is not null and b.won is null then null else (ts.goals_against + coalesce(b.goals_against, 0))::int end,
    case
      when b.team_id is not null and b.won is null
        then ((ts.goals_for - ts.goals_against) + coalesce(b.goal_difference, 0))::int
      else (ts.goals_for + coalesce(b.goals_for, 0) - ts.goals_against - coalesce(b.goals_against, 0))::int
    end,
    greatest(0, (ts.won * 3 + ts.drawn + coalesce(b.points, 0))::int),
    now()
  from team_stats ts
  left join public.standings_baselines b
    on b.season_id = p_season_id and b.team_id = ts.team_id
  on conflict (season_id, team_id) do update set
    played = excluded.played,
    won = excluded.won,
    drawn = excluded.drawn,
    lost = excluded.lost,
    goals_for = excluded.goals_for,
    goals_against = excluded.goals_against,
    goal_difference = excluded.goal_difference,
    points = excluded.points,
    updated_at = now();

  get diagnostics v_updated_count = row_count;

  return jsonb_build_object(
    'success', true,
    'season_id', p_season_id,
    'rows_updated', v_updated_count
  );
end;
$$;
