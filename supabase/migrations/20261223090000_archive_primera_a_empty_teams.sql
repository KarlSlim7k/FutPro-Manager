-- Halcones, River Plate y Vaper aparecen en la tabla de Primera A con cero partidos jugados.
-- Se quitan de la tabla y se archivan, para que un recálculo no los vuelva a agregar.
--
-- Sus partidos ganados por default NO se borran: esos puntos son de los rivales, y tocar
-- public.matches dispara el recálculo de toda la tabla y perdería los datos oficiales.
--
-- Solo afecta a la liga primera-a, y solo si la fila sigue en ceros. Se puede ejecutar más de una vez.

with vacios as (
  select s.id as standing_id, s.team_id
  from public.standings s
  join public.teams t on t.id = s.team_id
  join public.leagues l on l.id = s.league_id
  join public.seasons se on se.id = s.season_id
  where l.slug = 'primera-a'
    and se.slug = 'temporada-2026'
    and t.slug in ('halcones', 'river-plate', 'vaper')
    and s.played = 0
    and s.points = 0
),
archivados as (
  update public.teams
  set status = 'archived'
  where id in (select team_id from vacios)
)
delete from public.standings
where id in (select standing_id from vacios);
