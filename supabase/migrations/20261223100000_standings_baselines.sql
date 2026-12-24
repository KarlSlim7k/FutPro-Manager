-- Capturar un resultado recalculaba la tabla solo con los partidos cargados y borraba lo acumulado
-- en las jornadas que se importaron ya sumadas (Primera A: 38 jornadas, 19 partidos cargados).
--
-- 1. standings_baselines guarda lo acumulado que no tiene partido cargado.
-- 2. El recálculo suma ese saldo a los partidos, y ya no cuenta la liguilla en la tabla general.
--
-- Si algún día se cargan las jornadas anteriores una por una, hay que restarlas del saldo.

create table if not exists public.standings_baselines (
  season_id uuid not null references public.seasons (id) on delete cascade,
  team_id uuid not null references public.teams (id) on delete cascade,
  league_id uuid not null references public.leagues (id) on delete cascade,
  played int not null default 0 check (played >= 0),
  won int not null default 0 check (won >= 0),
  drawn int not null default 0 check (drawn >= 0),
  lost int not null default 0 check (lost >= 0),
  goals_for int not null default 0 check (goals_for >= 0),
  goals_against int not null default 0 check (goals_against >= 0),
  points int not null default 0 check (points >= 0),
  created_at timestamptz not null default now(),
  primary key (season_id, team_id),
  check (played = won + drawn + lost)
);

alter table public.standings_baselines enable row level security;

-- Misma lectura que standings: quien recalcula tiene que poder ver el saldo.
-- Sin políticas de escritura: solo se cambia con migraciones.
drop policy if exists "standings_baselines_public_or_member_read" on public.standings_baselines;
create policy "standings_baselines_public_or_member_read"
on public.standings_baselines
for select
to anon, authenticated
using (
  public.league_is_public_active(league_id)
  or public.can_access_league(league_id)
);

grant select on public.standings_baselines to anon, authenticated;

-- Saldo = tabla oficial actual menos los partidos cargados de fase regular.
-- Solo las dos temporadas importadas ya sumadas.
insert into public.standings_baselines (
  season_id, team_id, league_id, played, won, drawn, lost, goals_for, goals_against, points
)
select
  s.season_id, s.team_id, s.league_id,
  s.played - m.played, s.won - m.won, s.drawn - m.drawn, s.lost - m.lost,
  s.goals_for - m.goals_for, s.goals_against - m.goals_against,
  s.points - (m.won * 3 + m.drawn)
from public.standings s
join public.seasons se on se.id = s.season_id
join public.leagues l on l.id = s.league_id
join public.teams t on t.id = s.team_id
cross join lateral (
  select
    count(*)::int as played,
    (count(*) filter (where x.gf > x.gc))::int as won,
    (count(*) filter (where x.gf = x.gc))::int as drawn,
    (count(*) filter (where x.gf < x.gc))::int as lost,
    coalesce(sum(x.gf), 0)::int as goals_for,
    coalesce(sum(x.gc), 0)::int as goals_against
  from (
    select
      case when mt.home_team_id = s.team_id then mt.home_score else mt.away_score end as gf,
      case when mt.home_team_id = s.team_id then mt.away_score else mt.home_score end as gc
    from public.matches mt
    where mt.season_id = s.season_id
      and mt.status = 'completed'
      and mt.stage = 'regular_season'
      and s.team_id in (mt.home_team_id, mt.away_team_id)
  ) x
) m
where l.slug in ('primera-a', 'primera-fuerza-especial')
  and se.slug = 'temporada-2026'
  and t.status <> 'archived'
on conflict (season_id, team_id) do nothing;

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
  -- Obtain league_id from season
  select league_id into v_league_id
  from public.seasons
  where id = p_season_id;

  if v_league_id is null then
    return jsonb_build_object('success', false, 'error', 'Season not found');
  end if;

  -- Upsert calculated stats from completed matches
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
    ts.played + coalesce(b.played, 0),
    ts.won + coalesce(b.won, 0),
    ts.drawn + coalesce(b.drawn, 0),
    ts.lost + coalesce(b.lost, 0),
    ts.goals_for + coalesce(b.goals_for, 0),
    ts.goals_against + coalesce(b.goals_against, 0),
    ts.goals_for + coalesce(b.goals_for, 0) - ts.goals_against - coalesce(b.goals_against, 0),
    ts.won * 3 + ts.drawn + coalesce(b.points, 0),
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

-- La fase del partido ahora decide si cuenta para la tabla.
drop trigger if exists trg_recalculate_standings on public.matches;
create trigger trg_recalculate_standings
after insert or update of status, home_score, away_score, stage or delete on public.matches
for each row execute function public.trigger_recalculate_standings_on_match_change();
