-- Migración: Alimentar FutPro Manager con datos verificados de Tercer Tiempo (cierre 2026)
--
-- Ligas cubiertas:
--   1. Primera Fuerza Especial (Liga Regional Luis Pirata Fuente) · Torneo 2026 · Piso Parejo (15 PJ)
--      - Conserva temporada-2026 anterior como completed (histórica).
--      - Actualiza torneo-actual-2026 con los 18 equipos vigentes, 14 sedes y 135 partidos (J-1 a J-16;
--        J-4 no se disputó). 129 marcadores verificados y 6 partidos completados sin marcador publicado (NULL).
--      - Tabla oficial de cierre 2026 (Programa 87) preservada vía standings_baselines en modo resumen:
--        PJ=15, Pts y DG exactos; G/E/P/GF/GC quedan en NULL (No disponible) sin estimar ni inventar cifras.
--   2. Primera Fuerza A · Temporada 2026-2027 · Jornadas 1 y 2
--      - Cierra temporada-2026 anterior como completed (histórica, campeón Perris F.C. en Prog. 76).
--      - Abre temporada-2026-2027 activa con 21 equipos vigentes, 9 sedes de J-1 y 18 partidos
--        (J-1: 7 jugados + 2 pendientes/pospuestos; J-2: 9 jugados con fecha/sede NULL al no publicarse).
--      - Tabla de posiciones calculada automáticamente desde los 16 partidos finalizados verificados.
--
-- Regla estricta: no se inventan jugadores, plantillas, tarjetas, anotadores por partido, fechas/sedes
-- faltantes ni desgloses G/E/P/GF/GC no respaldados por fuentes verificadas (Programas 54-87 y partidos Supabase).

do $$
declare
  v_creator_id uuid;
  v_pfe_league_id uuid;
  v_pfe_season_id uuid;
  v_pfa_league_id uuid;
  v_pfa_season_id uuid;
begin
  -- 0. Ocultar ligas de prueba si existen
  update public.leagues
  set is_public = false, status = 'inactive', updated_at = now()
  where slug in ('liga-municipal-perote', 'liga-qa-codex');

  select coalesce(
    (select created_by from public.leagues where slug = 'primera-fuerza-especial' limit 1),
    (select id from public.profiles where global_role = 'super_admin' order by created_at asc limit 1),
    'a37100ec-d8cd-4a46-bca4-49f86e1cade6'::uuid
  ) into v_creator_id;

  -- 1. Asegurar ligas públicas activas y actualizar descripción
  insert into public.leagues (name, slug, description, region, city, state, country, is_public, status, created_by)
  values
    ('Primera Fuerza Especial', 'primera-fuerza-especial', 'Liga Regional Luis Pirata Fuente · Torneo 2026 · Piso Parejo (15 PJ, cierre 2026)', 'Perote, Veracruz', 'Perote', 'Veracruz', 'Mexico', true, 'active', v_creator_id),
    ('Primera A', 'primera-a', 'Primera Fuerza A · Temporada 2026-2027 · Jornadas 1 y 2', 'Perote, Veracruz', 'Perote', 'Veracruz', 'Mexico', true, 'active', v_creator_id)
  on conflict (slug) do update set
    name = excluded.name,
    description = excluded.description,
    is_public = true,
    status = 'active',
    updated_at = now();

  select id into v_pfe_league_id from public.leagues where slug = 'primera-fuerza-especial';
  select id into v_pfa_league_id from public.leagues where slug = 'primera-a';

  -- 2. Temporadas: preservar anteriores como completed y activar las vigentes
  update public.seasons
  set status = 'completed', updated_at = now()
  where league_id = v_pfe_league_id and slug = 'temporada-2026';

  insert into public.seasons (league_id, name, slug, start_date, end_date, status)
  values (v_pfe_league_id, 'Torneo 2026 · Piso Parejo', 'torneo-actual-2026', '2026-08-16', '2026-12-31', 'active')
  on conflict (league_id, slug) do update set
    name = excluded.name,
    start_date = excluded.start_date,
    end_date = excluded.end_date,
    status = 'active',
    updated_at = now()
  returning id into v_pfe_season_id;

  update public.seasons
  set status = 'completed', updated_at = now()
  where league_id = v_pfa_league_id and slug = 'temporada-2026';

  insert into public.seasons (league_id, name, slug, start_date, end_date, status)
  values (v_pfa_league_id, 'Temporada 2026-2027', 'temporada-2026-2027', '2026-12-20', '2027-06-30', 'active')
  on conflict (league_id, slug) do update set
    name = excluded.name,
    start_date = excluded.start_date,
    end_date = excluded.end_date,
    status = 'active',
    updated_at = now()
  returning id into v_pfa_season_id;

  -- 3. Equipos Primera Fuerza Especial (18 activos; archivar 2 de temporada anterior)
  insert into public.teams (league_id, name, slug, status) values
    (v_pfe_league_id, 'Sor Juana', 'sor-juana', 'active'),
    (v_pfe_league_id, 'Juárez F.C.', 'juarez-fc', 'active'),
    (v_pfe_league_id, 'Red Bull''s', 'red-bull', 'active'),
    (v_pfe_league_id, 'Galaxi', 'galaxi', 'active'),
    (v_pfe_league_id, 'Real Victoria', 'real-victoria', 'active'),
    (v_pfe_league_id, 'Sabinal', 'sabinal', 'active'),
    (v_pfe_league_id, 'Arsenal', 'arsenal', 'active'),
    (v_pfe_league_id, 'Halcones', 'halcones', 'active'),
    (v_pfe_league_id, 'Dep. Guerrero', 'guerreros-fc', 'active'),
    (v_pfe_league_id, 'Molinos', 'molinos', 'active'),
    (v_pfe_league_id, 'Liverpool', 'liverpool', 'active'),
    (v_pfe_league_id, 'Micheleros', 'micheleros', 'active'),
    (v_pfe_league_id, 'Ranger''s', 'rangers', 'active'),
    (v_pfe_league_id, 'Pinochos', 'pinochos', 'active'),
    (v_pfe_league_id, 'Tiburones', 'tiburones', 'active'),
    (v_pfe_league_id, 'Aferrados', 'aferrados', 'active'),
    (v_pfe_league_id, 'Manchester', 'manchester', 'active'),
    (v_pfe_league_id, 'Bad''s', 'bads', 'active')
  on conflict (league_id, slug) do update set
    name = excluded.name,
    status = 'active',
    updated_at = now();

  update public.teams
  set status = 'archived', updated_at = now()
  where league_id = v_pfe_league_id
    and slug in ('felinos', 'union-victoria');

  delete from public.standings
  where season_id = v_pfe_season_id
    and team_id in (select id from public.teams where league_id = v_pfe_league_id and status = 'archived');

  delete from public.standings_baselines
  where season_id = v_pfe_season_id
    and team_id in (select id from public.teams where league_id = v_pfe_league_id and status = 'archived');

  -- 4. Equipos Primera Fuerza A (21 activos en temporada 2026-2027; archivar no participantes)
  insert into public.teams (league_id, name, slug, status) values
    (v_pfa_league_id, 'Atlético Libertad', 'atletico-libertad', 'active'),
    (v_pfa_league_id, 'Barrio Unido', 'barrio-unido', 'active'),
    (v_pfa_league_id, 'Boca Jr', 'boca-jr', 'active'),
    (v_pfa_league_id, 'Bravos', 'bravos', 'active'),
    (v_pfa_league_id, 'Col. F.C.', 'col-fc', 'active'),
    (v_pfa_league_id, 'Correcaminos', 'correcaminos', 'active'),
    (v_pfa_league_id, 'Coyotes Neza', 'coyotes-neza', 'active'),
    (v_pfa_league_id, 'Cuervos', 'cuervos', 'active'),
    (v_pfa_league_id, 'Dep. Jardín', 'dep-jardin', 'active'),
    (v_pfa_league_id, 'Everton', 'everton', 'active'),
    (v_pfa_league_id, 'Máquina del Mal', 'maquina-del-mal', 'active'),
    (v_pfa_league_id, 'Mi Barrio', 'mi-barrio', 'active'),
    (v_pfa_league_id, 'Molinos', 'molinos', 'active'),
    (v_pfa_league_id, 'Nápoles', 'napoles', 'active'),
    (v_pfa_league_id, 'Pescados', 'pescados', 'active'),
    (v_pfa_league_id, 'P.S.G.', 'psg', 'active'),
    (v_pfa_league_id, 'Pumas', 'pumas', 'active'),
    (v_pfa_league_id, 'Racing', 'racing', 'active'),
    (v_pfa_league_id, 'Sarabia', 'sarabia', 'active'),
    (v_pfa_league_id, 'Victoria FC', 'victoria-fc', 'active'),
    (v_pfa_league_id, 'Viveros', 'viveros', 'active')
  on conflict (league_id, slug) do update set
    name = excluded.name,
    status = 'active',
    updated_at = now();

  update public.teams
  set status = 'archived', updated_at = now()
  where league_id = v_pfa_league_id
    and slug in ('halcones', 'river-plate', 'vaper', 'perris-fc', 'warners');

  delete from public.standings
  where season_id = v_pfa_season_id
    and team_id in (select id from public.teams where league_id = v_pfa_league_id and status = 'archived');

  -- 5. Sedes verificadas (inserción idempotente por liga y nombre)
  insert into public.venues (league_id, name, city, state)
  select v_pfe_league_id, v.name, 'Perote', 'Veracruz'
  from (values
    ('Bachiller'),
    ('Benito Juárez'),
    ('C. Azteca'),
    ('Estadio'),
    ('Fco. I Madero'),
    ('Ferrocarrilero (2)'),
    ('Gpe. Victoria'),
    ('La Gloria'),
    ('Libertad'),
    ('Molinos'),
    ('Sabinal'),
    ('Sierra de Agua'),
    ('Tlalconteno'),
    ('Vicente Gro.')
  ) as v(name)
  where not exists (
    select 1 from public.venues existing
    where existing.league_id = v_pfe_league_id and existing.name = v.name
  );

  insert into public.venues (league_id, name, city, state)
  select v_pfa_league_id, v.name, 'Perote', 'Veracruz'
  from (values
    ('C. Azteca'),
    ('Cerro de León'),
    ('Col. 20 nov'),
    ('Estadio'),
    ('Flores Magón'),
    ('La Toma'),
    ('Los Altos'),
    ('R. Figueroa'),
    ('Vicente Gro.')
  ) as v(name)
  where not exists (
    select 1 from public.venues existing
    where existing.league_id = v_pfa_league_id and existing.name = v.name
  );

  -- 6. Partidos Primera Fuerza Especial (torneo-actual-2026: 135 partidos, J-1 a J-16; J-4 no disputada)
  delete from public.matches
  where season_id = v_pfe_season_id
    and stage = 'regular_season';

  insert into public.matches (
    league_id, season_id, home_team_id, away_team_id, venue_id,
    scheduled_at, status, home_score, away_score, round_name, stage, leg
  )
  select
    v_pfe_league_id,
    v_pfe_season_id,
    ht.id,
    at.id,
    (select v.id from public.venues v where v.league_id = v_pfe_league_id and v.name = m.venue_name order by v.created_at asc limit 1),
    m.scheduled_at::timestamptz,
    m.status::public.match_status,
    m.home_score::int,
    m.away_score::int,
    m.round_name,
    'regular_season'::public.match_stage,
    'single'::public.match_leg
  from (values
    ('Jornada 1', 'micheleros', 'bads', 4, 1, '2026-08-16T12:00:00-06:00', 'Bachiller', 'completed'),
    ('Jornada 1', 'halcones', 'sor-juana', 0, 3, '2026-08-16T08:00:00-06:00', 'Estadio', 'completed'),
    ('Jornada 1', 'red-bull', 'juarez-fc', 0, 1, '2026-08-16T12:00:00-06:00', 'Libertad', 'completed'),
    ('Jornada 1', 'arsenal', 'rangers', 3, 1, '2026-08-16T10:00:00-06:00', 'Libertad', 'completed'),
    ('Jornada 1', 'liverpool', 'molinos', 2, 0, '2026-08-16T13:00:00-06:00', 'La Gloria', 'completed'),
    ('Jornada 1', 'manchester', 'sabinal', 4, 4, '2026-08-16T10:00:00-06:00', 'Sabinal', 'completed'),
    ('Jornada 1', 'guerreros-fc', 'aferrados', 3, 2, '2026-08-16T08:00:00-06:00', 'Vicente Gro.', 'completed'),
    ('Jornada 1', 'galaxi', 'pinochos', 4, 0, '2026-08-16T16:00:00-06:00', 'C. Azteca', 'completed'),
    ('Jornada 1', 'real-victoria', 'tiburones', 0, 1, '2026-08-16T08:00:00-06:00', 'Gpe. Victoria', 'completed'),
    ('Jornada 2', 'sor-juana', 'micheleros', 8, 2, '2026-08-23T08:00:00-06:00', 'Estadio', 'completed'),
    ('Jornada 2', 'juarez-fc', 'halcones', 1, 1, '2026-08-23T08:00:00-06:00', 'Benito Juárez', 'completed'),
    ('Jornada 2', 'rangers', 'red-bull', 1, 2, '2026-08-23T08:00:00-06:00', 'Libertad', 'completed'),
    ('Jornada 2', 'molinos', 'arsenal', 1, 0, '2026-08-23T16:00:00-06:00', 'Molinos', 'completed'),
    ('Jornada 2', 'sabinal', 'liverpool', 5, 2, '2026-08-23T10:00:00-06:00', 'Sabinal', 'completed'),
    ('Jornada 2', 'pinochos', 'guerreros-fc', 2, 4, '2026-08-22T20:15:00-06:00', 'Estadio', 'completed'),
    ('Jornada 2', 'bads', 'real-victoria', 1, 4, '2026-08-23T10:00:00-06:00', 'Estadio', 'completed'),
    ('Jornada 2', 'tiburones', 'galaxi', 1, 2, null, null, 'completed'),
    ('Jornada 2', 'aferrados', 'manchester', 5, 0, null, null, 'completed'),
    ('Jornada 3', 'arsenal', 'sabinal', 1, 1, null, 'Libertad', 'completed'),
    ('Jornada 3', 'micheleros', 'juarez-fc', 2, 3, null, 'Bachiller', 'completed'),
    ('Jornada 3', 'halcones', 'rangers', 1, 6, null, 'Estadio', 'completed'),
    ('Jornada 3', 'red-bull', 'molinos', 5, 1, null, 'Estadio', 'completed'),
    ('Jornada 3', 'liverpool', 'aferrados', 1, 3, null, 'La Gloria', 'completed'),
    ('Jornada 3', 'manchester', 'pinochos', 1, 1, null, 'Libertad', 'completed'),
    ('Jornada 3', 'guerreros-fc', 'tiburones', 1, 2, null, 'Vicente Gro.', 'completed'),
    ('Jornada 3', 'sor-juana', 'bads', 2, 0, null, 'Estadio', 'completed'),
    ('Jornada 3', 'real-victoria', 'galaxi', 3, 5, null, 'Gpe. Victoria', 'completed'),
    ('Jornada 5', 'micheleros', 'molinos', 1, 1, '2026-09-13T10:00:00-06:00', 'Bachiller', 'completed'),
    ('Jornada 5', 'halcones', 'sabinal', 3, 2, '2026-09-13T08:00:00-06:00', 'Estadio', 'completed'),
    ('Jornada 5', 'red-bull', 'aferrados', 3, 2, '2026-09-13T08:00:00-06:00', 'Sierra de Agua', 'completed'),
    ('Jornada 5', 'arsenal', 'pinochos', 1, 2, '2026-09-13T10:00:00-06:00', 'Libertad', 'completed'),
    ('Jornada 5', 'liverpool', 'tiburones', null, null, '2026-09-13T13:00:00-06:00', 'La Gloria', 'completed'),
    ('Jornada 5', 'real-victoria', 'manchester', 2, 0, '2026-09-13T08:00:00-06:00', 'Gpe. Victoria', 'completed'),
    ('Jornada 5', 'guerreros-fc', 'galaxi', 0, 2, '2026-09-13T08:00:00-06:00', 'Vicente Gro.', 'completed'),
    ('Jornada 5', 'bads', 'juarez-fc', 5, 4, '2026-09-13T10:00:00-06:00', 'Estadio', 'completed'),
    ('Jornada 5', 'sor-juana', 'rangers', 4, 2, '2026-09-12T18:30:00-06:00', 'Estadio', 'completed'),
    ('Jornada 6', 'pinochos', 'red-bull', 1, 7, null, null, 'completed'),
    ('Jornada 6', 'rangers', 'juarez-fc', 0, 2, null, null, 'completed'),
    ('Jornada 6', 'halcones', 'aferrados', 2, 0, null, null, 'completed'),
    ('Jornada 6', 'real-victoria', 'liverpool', 1, 0, null, null, 'completed'),
    ('Jornada 6', 'bads', 'guerreros-fc', 0, 5, null, null, 'completed'),
    ('Jornada 6', 'sabinal', 'micheleros', 1, 1, null, null, 'completed'),
    ('Jornada 6', 'galaxi', 'manchester', 1, 1, null, null, 'completed'),
    ('Jornada 6', 'tiburones', 'arsenal', 0, 2, null, null, 'completed'),
    ('Jornada 6', 'molinos', 'sor-juana', 0, 1, null, null, 'completed'),
    ('Jornada 7', 'halcones', 'pinochos', 4, 1, null, null, 'completed'),
    ('Jornada 7', 'rangers', 'bads', 6, 1, null, null, 'completed'),
    ('Jornada 7', 'sabinal', 'sor-juana', 0, 5, null, null, 'completed'),
    ('Jornada 7', 'red-bull', 'tiburones', 7, 2, null, null, 'completed'),
    ('Jornada 7', 'liverpool', 'galaxi', 2, 1, null, null, 'completed'),
    ('Jornada 7', 'manchester', 'guerreros-fc', 0, 5, null, null, 'completed'),
    ('Jornada 7', 'micheleros', 'aferrados', 3, 1, null, null, 'completed'),
    ('Jornada 7', 'juarez-fc', 'molinos', 3, 1, null, null, 'completed'),
    ('Jornada 7', 'arsenal', 'real-victoria', 2, 1, null, null, 'completed'),
    ('Jornada 8', 'pinochos', 'micheleros', 2, 5, null, 'Estadio', 'completed'),
    ('Jornada 8', 'tiburones', 'halcones', 0, 1, null, 'Estadio', 'completed'),
    ('Jornada 8', 'real-victoria', 'red-bull', 5, 0, null, 'Gpe. Victoria', 'completed'),
    ('Jornada 8', 'galaxi', 'arsenal', 3, 0, null, 'La Gloria', 'completed'),
    ('Jornada 8', 'guerreros-fc', 'liverpool', 4, 1, null, 'Vicente Gro.', 'completed'),
    ('Jornada 8', 'bads', 'manchester', 1, 4, null, 'Estadio', 'completed'),
    ('Jornada 8', 'aferrados', 'sor-juana', 0, 3, null, 'Benito Juárez', 'completed'),
    ('Jornada 8', 'sabinal', 'juarez-fc', 1, 2, null, 'Sabinal', 'completed'),
    ('Jornada 8', 'molinos', 'rangers', 2, 1, null, 'Ferrocarrilero (2)', 'completed'),
    ('Jornada 9', 'micheleros', 'tiburones', 2, 1, null, 'Bachiller', 'completed'),
    ('Jornada 9', 'halcones', 'real-victoria', 1, 2, null, 'Estadio', 'completed'),
    ('Jornada 9', 'red-bull', 'galaxi', 1, 1, null, 'Sierra de Agua', 'completed'),
    ('Jornada 9', 'arsenal', 'guerreros-fc', 3, 1, null, 'Fco. I Madero', 'completed'),
    ('Jornada 9', 'liverpool', 'manchester', 4, 0, null, 'La Gloria', 'completed'),
    ('Jornada 9', 'molinos', 'bads', 3, 2, null, 'Estadio', 'completed'),
    ('Jornada 9', 'sor-juana', 'pinochos', 4, 3, null, 'Estadio', 'completed'),
    ('Jornada 9', 'juarez-fc', 'aferrados', 2, 0, null, 'Benito Juárez', 'completed'),
    ('Jornada 9', 'rangers', 'sabinal', 1, 4, null, 'Libertad', 'completed'),
    ('Jornada 10', 'real-victoria', 'micheleros', 2, 1, null, 'Gpe. Victoria', 'completed'),
    ('Jornada 10', 'galaxi', 'halcones', 0, 2, null, 'Tlalconteno', 'completed'),
    ('Jornada 10', 'guerreros-fc', 'red-bull', 2, 2, null, 'Vicente Gro.', 'completed'),
    ('Jornada 10', 'manchester', 'arsenal', 0, 2, null, 'Fco. I Madero', 'completed'),
    ('Jornada 10', 'bads', 'liverpool', 0, 5, null, 'Estadio', 'completed'),
    ('Jornada 10', 'tiburones', 'sor-juana', 1, 1, null, 'Estadio', 'completed'),
    ('Jornada 10', 'aferrados', 'rangers', 2, 2, null, 'Benito Juárez', 'completed'),
    ('Jornada 10', 'sabinal', 'molinos', 0, 1, null, 'Libertad', 'completed'),
    ('Jornada 10', 'pinochos', 'juarez-fc', 1, 1, null, null, 'completed'),
    ('Jornada 11', 'sor-juana', 'real-victoria', 4, 4, '2026-11-08T00:30:00Z', 'Estadio', 'completed'),
    ('Jornada 11', 'halcones', 'guerreros-fc', 2, 2, '2026-11-08T14:00:00Z', 'Estadio', 'completed'),
    ('Jornada 11', 'red-bull', 'manchester', 3, 1, '2026-11-08T14:00:00Z', 'Sierra de Agua', 'completed'),
    ('Jornada 11', 'arsenal', 'liverpool', 3, 2, '2026-11-08T14:00:00Z', 'Fco. I Madero', 'completed'),
    ('Jornada 11', 'juarez-fc', 'tiburones', 2, 1, '2026-11-08T14:00:00Z', 'Benito Juárez', 'completed'),
    ('Jornada 11', 'rangers', 'pinochos', 0, 1, '2026-11-08T14:00:00Z', 'Libertad', 'completed'),
    ('Jornada 11', 'sabinal', 'bads', 3, 1, '2026-11-08T16:00:00Z', 'Sabinal', 'completed'),
    ('Jornada 11', 'micheleros', 'galaxi', 0, 3, '2026-11-08T18:00:00Z', 'Bachiller', 'completed'),
    ('Jornada 11', 'molinos', 'aferrados', 6, 5, '2026-11-08T18:00:00Z', 'Estadio', 'completed'),
    ('Jornada 12', 'pinochos', 'molinos', 1, 1, '2026-11-15T02:30:00Z', 'Estadio', 'completed'),
    ('Jornada 12', 'guerreros-fc', 'micheleros', 6, 3, '2026-11-15T14:00:00Z', 'Vicente Gro.', 'completed'),
    ('Jornada 12', 'real-victoria', 'juarez-fc', 3, 0, '2026-11-15T14:00:00Z', 'Gpe. Victoria', 'completed'),
    ('Jornada 12', 'aferrados', 'sabinal', 0, 1, '2026-11-15T14:00:00Z', 'Benito Juárez', 'completed'),
    ('Jornada 12', 'liverpool', 'red-bull', 3, 2, '2026-11-15T15:00:00Z', 'La Gloria', 'completed'),
    ('Jornada 12', 'bads', 'arsenal', 4, 5, '2026-11-15T16:00:00Z', 'Estadio', 'completed'),
    ('Jornada 12', 'galaxi', 'sor-juana', 3, 0, '2026-11-15T17:00:00Z', 'La Gloria', 'completed'),
    ('Jornada 12', 'manchester', 'halcones', 0, 5, '2026-11-15T18:00:00Z', 'Fco. I Madero', 'completed'),
    ('Jornada 12', 'tiburones', 'rangers', 3, 3, null, null, 'completed'),
    ('Jornada 13', 'sor-juana', 'guerreros-fc', 5, 2, '2026-11-22T00:30:00Z', 'Estadio', 'completed'),
    ('Jornada 13', 'halcones', 'liverpool', 2, 2, '2026-11-22T14:00:00Z', 'Estadio', 'completed'),
    ('Jornada 13', 'red-bull', 'arsenal', 1, 0, '2026-11-22T14:00:00Z', 'Sierra de Agua', 'completed'),
    ('Jornada 13', 'aferrados', 'bads', null, null, '2026-11-22T14:00:00Z', 'Benito Juárez', 'completed'),
    ('Jornada 13', 'rangers', 'real-victoria', null, null, '2026-11-22T14:00:00Z', 'Libertad', 'completed'),
    ('Jornada 13', 'sabinal', 'pinochos', null, null, '2026-11-22T16:00:00Z', 'Sabinal', 'completed'),
    ('Jornada 13', 'micheleros', 'manchester', null, null, '2026-11-22T18:00:00Z', 'Bachiller', 'completed'),
    ('Jornada 13', 'juarez-fc', 'galaxi', 2, 4, '2026-11-22T22:00:00Z', 'Benito Juárez', 'completed'),
    ('Jornada 13', 'molinos', 'tiburones', 3, 0, '2026-11-22T22:00:00Z', 'Molinos', 'completed'),
    ('Jornada 14', 'pinochos', 'aferrados', 5, 0, '2026-11-29T01:00:00Z', 'Estadio', 'completed'),
    ('Jornada 14', 'arsenal', 'halcones', 1, 0, '2026-11-29T14:00:00Z', 'Fco. I Madero', 'completed'),
    ('Jornada 14', 'guerreros-fc', 'juarez-fc', 0, 1, '2026-11-29T14:00:00Z', 'Vicente Gro.', 'completed'),
    ('Jornada 14', 'real-victoria', 'molinos', 1, 2, '2026-11-29T14:00:00Z', 'Gpe. Victoria', 'completed'),
    ('Jornada 14', 'tiburones', 'sabinal', 2, 4, '2026-11-29T14:00:00Z', 'Estadio', 'completed'),
    ('Jornada 14', 'liverpool', 'micheleros', 2, 2, '2026-11-29T15:00:00Z', 'La Gloria', 'completed'),
    ('Jornada 14', 'galaxi', 'rangers', 2, 6, '2026-11-29T17:00:00Z', 'La Gloria', 'completed'),
    ('Jornada 14', 'manchester', 'sor-juana', 0, 5, '2026-11-29T18:00:00Z', 'Fco. I Madero', 'completed'),
    ('Jornada 14', 'bads', 'red-bull', 0, 1, null, null, 'completed'),
    ('Jornada 15', 'sor-juana', 'liverpool', 3, 1, '2026-12-06T00:30:00Z', 'Estadio', 'completed'),
    ('Jornada 15', 'pinochos', 'bads', 4, 4, '2026-12-06T02:30:00Z', 'Estadio', 'completed'),
    ('Jornada 15', 'halcones', 'red-bull', 0, 0, '2026-12-06T14:00:00Z', 'Estadio', 'completed'),
    ('Jornada 15', 'juarez-fc', 'manchester', 5, 0, '2026-12-06T14:00:00Z', 'Ferrocarrilero (2)', 'completed'),
    ('Jornada 15', 'rangers', 'guerreros-fc', 4, 0, '2026-12-06T14:00:00Z', 'Libertad', 'completed'),
    ('Jornada 15', 'aferrados', 'tiburones', null, null, '2026-12-06T14:00:00Z', 'Benito Juárez', 'completed'),
    ('Jornada 15', 'micheleros', 'arsenal', 1, 1, '2026-12-06T16:00:00Z', 'Bachiller', 'completed'),
    ('Jornada 15', 'molinos', 'galaxi', 3, 5, '2026-12-06T16:00:00Z', 'Estadio', 'completed'),
    ('Jornada 15', 'sabinal', 'real-victoria', 3, 2, null, null, 'completed'),
    ('Jornada 16', 'red-bull', 'micheleros', 5, 0, '2026-12-20T14:00:00Z', 'Estadio', 'completed'),
    ('Jornada 16', 'arsenal', 'sor-juana', 0, 2, '2026-12-20T14:00:00Z', 'Fco. I Madero', 'completed'),
    ('Jornada 16', 'guerreros-fc', 'molinos', 4, 1, '2026-12-20T14:00:00Z', 'Vicente Gro.', 'completed'),
    ('Jornada 16', 'real-victoria', 'aferrados', 5, 0, '2026-12-20T14:00:00Z', 'Gpe. Victoria', 'completed'),
    ('Jornada 16', 'bads', 'halcones', 1, 4, '2026-12-20T16:00:00Z', 'Estadio', 'completed'),
    ('Jornada 16', 'galaxi', 'sabinal', 0, 1, '2026-12-20T17:00:00Z', 'La Gloria', 'completed'),
    ('Jornada 16', 'manchester', 'rangers', 0, 5, '2026-12-20T18:00:00Z', 'Fco. I Madero', 'completed'),
    ('Jornada 16', 'tiburones', 'pinochos', 2, 3, '2026-12-20T18:00:00Z', 'Estadio', 'completed'),
    ('Jornada 16', 'liverpool', 'juarez-fc', 0, 2, '2026-12-20T19:00:00Z', 'La Gloria', 'completed')
  ) as m(round_name, home_slug, away_slug, home_score, away_score, scheduled_at, venue_name, status)
  join public.teams ht on ht.league_id = v_pfe_league_id and ht.slug = m.home_slug
  join public.teams at on at.league_id = v_pfe_league_id and at.slug = m.away_slug;

  -- 7. Saldos resumen Primera Fuerza Especial (Piso Parejo · Programa 87)
  -- Preserva los 15 PJ, Pts y DG oficiales de la liga manteniendo G/E/P/GF/GC en NULL.
  delete from public.standings_baselines where season_id = v_pfe_season_id;

  insert into public.standings_baselines (
    season_id, team_id, league_id,
    played, won, drawn, lost, goals_for, goals_against, goal_difference, points
  )
  select
    v_pfe_season_id, t.id, v_pfe_league_id,
    b.played, null, null, null, null, null, b.goal_difference, b.points
  from (values
    ('sor-juana', 0, 0, 0),
    ('juarez-fc', 0, 0, 0),
    ('red-bull', 0, 0, 0),
    ('galaxi', 0, 0, 0),
    ('real-victoria', 1, 2, 3),
    ('sabinal', 1, 0, 3),
    ('arsenal', 0, 0, 0),
    ('halcones', 0, 2, 0),
    ('guerreros-fc', 0, 0, 0),
    ('molinos', 0, 0, 0),
    ('liverpool', 1, -1, 3),
    ('micheleros', 1, 1, 2),
    ('rangers', 1, -3, 0),
    ('pinochos', 1, -2, 0),
    ('tiburones', 2, 0, 3),
    ('aferrados', 2, 1, 3),
    ('manchester', 1, -1, 0),
    ('bads', 1, -4, 0)
  ) as b(team_slug, played, goal_difference, points)
  join public.teams t on t.league_id = v_pfe_league_id and t.slug = b.team_slug;

  perform public.recalculate_season_standings(v_pfe_season_id);

  -- 8. Partidos Primera Fuerza A (temporada-2026-2027: J-1 y J-2)
  -- J-1: 7 finalizados + 2 pendientes/sin marcador (postponed, NULL). Atl. Libertad descansó.
  -- J-2: 9 finalizados reportados en Programa 87 (fecha/hora y sede no publicadas -> NULL).
  delete from public.matches
  where season_id = v_pfa_season_id
    and stage = 'regular_season';

  insert into public.matches (
    league_id, season_id, home_team_id, away_team_id, venue_id,
    scheduled_at, status, home_score, away_score, round_name, stage, leg
  )
  select
    v_pfa_league_id,
    v_pfa_season_id,
    ht.id,
    at.id,
    (select v.id from public.venues v where v.league_id = v_pfa_league_id and v.name = m.venue_name order by v.created_at asc limit 1),
    m.scheduled_at::timestamptz,
    m.status::public.match_status,
    m.home_score::int,
    m.away_score::int,
    m.round_name,
    'regular_season'::public.match_stage,
    'single'::public.match_leg
  from (values
    ('Jornada 1', 'pumas', 'bravos', 1, 1, '2026-12-20T14:00:00Z', 'R. Figueroa', 'completed'),
    ('Jornada 1', 'racing', 'mi-barrio', 6, 3, '2026-12-20T16:00:00Z', 'Flores Magón', 'completed'),
    ('Jornada 1', 'barrio-unido', 'psg', 0, 1, '2026-12-20T16:00:00Z', 'C. Azteca', 'completed'),
    ('Jornada 1', 'correcaminos', 'victoria-fc', 2, 4, '2026-12-20T16:00:00Z', 'Cerro de León', 'completed'),
    ('Jornada 1', 'viveros', 'pescados', null, null, '2026-12-20T16:00:00Z', 'Col. 20 nov', 'postponed'),
    ('Jornada 1', 'dep-jardin', 'sarabia', 1, 1, '2026-12-20T16:00:00Z', 'Vicente Gro.', 'completed'),
    ('Jornada 1', 'boca-jr', 'cuervos', 1, 0, '2026-12-20T18:00:00Z', 'Los Altos', 'completed'),
    ('Jornada 1', 'everton', 'napoles', 1, 3, '2026-12-20T20:00:00Z', 'Estadio', 'completed'),
    ('Jornada 1', 'coyotes-neza', 'molinos', null, null, '2026-12-20T20:00:00Z', 'La Toma', 'postponed'),
    ('Jornada 2', 'sarabia', 'atletico-libertad', 8, 2, null, null, 'completed'),
    ('Jornada 2', 'pescados', 'pumas', 1, 3, null, null, 'completed'),
    ('Jornada 2', 'bravos', 'boca-jr', 1, 2, null, null, 'completed'),
    ('Jornada 2', 'molinos', 'dep-jardin', 3, 3, null, null, 'completed'),
    ('Jornada 2', 'napoles', 'correcaminos', 4, 1, null, null, 'completed'),
    ('Jornada 2', 'psg', 'everton', 7, 6, null, null, 'completed'),
    ('Jornada 2', 'racing', 'barrio-unido', 1, 0, null, null, 'completed'),
    ('Jornada 2', 'victoria-fc', 'col-fc', 1, 2, null, null, 'completed'),
    ('Jornada 2', 'maquina-del-mal', 'coyotes-neza', 1, 8, null, null, 'completed')
  ) as m(round_name, home_slug, away_slug, home_score, away_score, scheduled_at, venue_name, status)
  join public.teams ht on ht.league_id = v_pfa_league_id and ht.slug = m.home_slug
  join public.teams at on at.league_id = v_pfa_league_id and at.slug = m.away_slug;

  -- Sin baselines para Primera A 2026-2027: todos los marcadores de J-1 y J-2 están cargados.
  delete from public.standings_baselines where season_id = v_pfa_season_id;
  perform public.recalculate_season_standings(v_pfa_season_id);
end $$;
