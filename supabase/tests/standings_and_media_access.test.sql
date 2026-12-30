-- Quién puede recalcular la tabla y escribir en league-media, por rol.
-- Solo contra Supabase local, con las migraciones aplicadas: npx supabase test db
-- Todo ocurre en una transacción que se deshace.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select no_plan();

-- Cuentas y datos inventados ------------------------------------------------
create schema access_test;
grant usage on schema access_test to anon, authenticated;

create table access_test.actors (name text primary key, id uuid);
insert into access_test.actors (name, id)
select name, gen_random_uuid()
from unnest(array['super','admin_l','admin_p','team_admin','coach','referee','socio','nadie','ex_admin']) as name;
insert into access_test.actors values ('anon', null);
grant select on access_test.actors to anon, authenticated;

insert into auth.users (instance_id, id, aud, role, email)
select '00000000-0000-0000-0000-000000000000', id, 'authenticated', 'authenticated', name || '@access.invalid'
from access_test.actors where id is not null;

create function access_test.uid(actor text) returns uuid language sql as
  $$ select id from access_test.actors where name = actor $$;

update public.profiles set global_role = 'super_admin' where id = access_test.uid('super');

insert into public.leagues (id, name, slug, is_public, status, created_by) values
  ('30000000-0000-4000-8000-000000000001', 'Liga L', 'access-l', true, 'active', access_test.uid('super')),
  ('30000000-0000-4000-8000-000000000002', 'Liga P', 'access-p', false, 'draft', access_test.uid('super'));
insert into public.seasons (id, league_id, name, slug, start_date, end_date, status) values
  ('30000000-0000-4000-8000-000000000003', '30000000-0000-4000-8000-000000000001', 'T uno', 't-uno', '2026-01-01', '2026-12-31', 'active');
insert into public.teams (id, league_id, name, slug) values
  ('30000000-0000-4000-8000-000000000005', '30000000-0000-4000-8000-000000000001', 'Azules', 'azules'),
  ('30000000-0000-4000-8000-000000000006', '30000000-0000-4000-8000-000000000001', 'Rojos', 'rojos'),
  ('30000000-0000-4000-8000-000000000007', '30000000-0000-4000-8000-000000000002', 'Privados', 'privados');
insert into public.players (id, league_id, full_name) values
  ('30000000-0000-4000-8000-000000000008', '30000000-0000-4000-8000-000000000001', 'Jugador L'),
  ('30000000-0000-4000-8000-000000000009', '30000000-0000-4000-8000-000000000002', 'Jugador P');

delete from public.league_members where league_id::text like '30000000-%';
insert into public.league_members (league_id, profile_id, role) values
  ('30000000-0000-4000-8000-000000000001', access_test.uid('admin_l'), 'league_admin'),
  ('30000000-0000-4000-8000-000000000002', access_test.uid('admin_p'), 'league_admin'),
  ('30000000-0000-4000-8000-000000000001', access_test.uid('referee'), 'referee'),
  ('30000000-0000-4000-8000-000000000001', access_test.uid('socio'), 'viewer');
insert into public.team_members (team_id, profile_id, role) values
  ('30000000-0000-4000-8000-000000000005', access_test.uid('team_admin'), 'team_admin'),
  ('30000000-0000-4000-8000-000000000005', access_test.uid('coach'), 'coach');
insert into public.matches (id, league_id, season_id, home_team_id, away_team_id, referee_id, scheduled_at) values
  ('30000000-0000-4000-8000-000000000010', '30000000-0000-4000-8000-000000000001', '30000000-0000-4000-8000-000000000003',
   '30000000-0000-4000-8000-000000000005', '30000000-0000-4000-8000-000000000006', access_test.uid('referee'), '2026-06-01');

-- Intenta una acción como ese actor y la deshace. `owner` es quien subió el archivo.
create function access_test.can(actor text, action text, path text, owner text default null, destination text default null)
returns boolean language plpgsql as $$
declare
  actor_id uuid := access_test.uid(actor);
  owner_uuid uuid := access_test.uid(owner);
  affected int := 0;
begin
  begin
    if action <> 'insert' then
      insert into storage.objects (bucket_id, name, owner, owner_id)
      values ('league-media', path, owner_uuid, owner_uuid::text);
    end if;
    perform set_config('request.jwt.claims',
      coalesce(json_build_object('sub', actor_id, 'role', 'authenticated')::text, '{"role":"anon"}'), true);
    perform set_config('request.jwt.claim.sub', coalesce(actor_id::text, ''), true);
    perform set_config('role', case when actor_id is null then 'anon' else 'authenticated' end, true);

    if action = 'insert' then
      insert into storage.objects (bucket_id, name, owner, owner_id)
      values ('league-media', path, actor_id, actor_id::text);
    elsif action = 'replace' then
      update storage.objects set metadata = '{"v":2}' where bucket_id = 'league-media' and name = path;
    elsif action = 'move' then
      update storage.objects set name = destination where bucket_id = 'league-media' and name = path;
    elsif action = 'delete' then
      perform set_config('storage.allow_delete_query', 'true', true);
      delete from storage.objects where bucket_id = 'league-media' and name = path;
    elsif action = 'read' then
      perform 1 from storage.objects where bucket_id = 'league-media' and name = path;
    end if;
    get diagnostics affected = row_count;
    if action = 'insert' then affected := 1; end if;
    raise exception 'deshacer' using errcode = 'P0001';
  exception
    when raise_exception then return affected > 0;
    when insufficient_privilege then return false;
  end;
end;
$$;

-- 1) Recálculo de la tabla ----------------------------------------------------
select ok(not has_function_privilege(r, 'public.recalculate_season_standings(uuid)', 'execute'),
          r || ' no puede llamar el recálculo')
from unnest(array['anon','authenticated']) as r;

-- El árbitro captura el resultado y el trigger sigue actualizando la tabla.
select set_config('request.jwt.claims', json_build_object('sub', access_test.uid('referee'), 'role', 'authenticated')::text, true);
select set_config('request.jwt.claim.sub', access_test.uid('referee')::text, true);
set local role authenticated;
update public.matches set status = 'completed', home_score = 2, away_score = 1
where id = '30000000-0000-4000-8000-000000000010';
reset role;
select set_config('request.jwt.claims', '', true);
select set_config('request.jwt.claim.sub', '', true);
select is(
  (select points from public.standings
   where season_id = '30000000-0000-4000-8000-000000000003' and team_id = '30000000-0000-4000-8000-000000000005'),
  3, 'la captura de un resultado sigue recalculando la tabla');

-- 2) Archivos -----------------------------------------------------------------
create table access_test.paths (path text, allowed text[]);
insert into access_test.paths values
  ('leagues/30000000-0000-4000-8000-000000000001/league/logo/a.png', array['super','admin_l']),
  ('leagues/30000000-0000-4000-8000-000000000001/gallery/a.png', array['super','admin_l']),
  ('leagues/30000000-0000-4000-8000-000000000001/players/30000000-0000-4000-8000-000000000008/photo/a.png', array['super','admin_l','team_admin','coach']),
  ('leagues/30000000-0000-4000-8000-000000000001/players/30000000-0000-4000-8000-000000000009/photo/a.png', array['super','admin_l']),
  ('leagues/30000000-0000-4000-8000-000000000001/teams/30000000-0000-4000-8000-000000000005/logo/a.png', array['super','admin_l','team_admin']),
  ('leagues/30000000-0000-4000-8000-000000000001/teams/30000000-0000-4000-8000-000000000006/logo/a.png', array['super','admin_l']),
  ('leagues/30000000-0000-4000-8000-000000000001/teams/30000000-0000-4000-8000-000000000007/logo/a.png', array['super','admin_l']),
  ('leagues/30000000-0000-4000-8000-000000000002/league/logo/a.png', array['super','admin_p']),
  ('leagues/cualquiera/a.png', array['super']),
  ('tutorials/a.png', array['super']),
  ('suelto.png', array[]::text[]);

select is(access_test.can(a.name, 'insert', p.path), a.name = any(p.allowed), a.name || ' sube ' || p.path)
from access_test.paths p cross join access_test.actors a;

-- Archivos de otra persona: solo quien administra esa liga.
select is(access_test.can(a.name, op, p.path),
          a.name = 'super'
            or (a.name = 'admin_l' and p.path like 'leagues/30000000-0000-4000-8000-000000000001/%')
            or (a.name = 'admin_p' and p.path like 'leagues/30000000-0000-4000-8000-000000000002/%'),
          a.name || ' ' || op || ' ajeno ' || p.path)
from access_test.paths p
cross join access_test.actors a
cross join unnest(array['replace','delete']) as op
where p.path like 'leagues/%';

-- Avatar: cada cuenta el suyo.
select is(access_test.can(a.name, 'insert', 'leagues/avatars/' || a.id || '/a.png'), true, a.name || ' sube su avatar')
from access_test.actors a where a.id is not null;
select is(access_test.can('socio', 'insert', 'leagues/avatars/' || access_test.uid('nadie') || '/a.png'), false,
          'nadie sube un avatar ajeno');
select is(access_test.can('anon', 'insert', 'leagues/avatars/x/a.png'), false, 'sin sesión no se sube');

-- Archivos propios: valen mientras el rol siga permitiendo la ruta.
select is(access_test.can('team_admin', op,
            'leagues/30000000-0000-4000-8000-000000000001/teams/30000000-0000-4000-8000-000000000005/logo/mio.png', 'team_admin'),
          true, 'team_admin ' || op || ' su archivo')
from unnest(array['replace','delete']) as op;
select is(access_test.can('ex_admin', op,
            'leagues/30000000-0000-4000-8000-000000000001/gallery/mio.png', 'ex_admin'),
          false, 'sin el rol ya no puede ' || op || ' lo que subió')
from unnest(array['replace','delete']) as op;
select is(access_test.can(a, 'move', 'leagues/30000000-0000-4000-8000-000000000001/gallery/mio.png', a,
            'leagues/30000000-0000-4000-8000-000000000002/gallery/mio.png'),
          false, a || ' no mueve su archivo a otra liga')
from unnest(array['admin_l','team_admin','ex_admin']) as a;

-- La lectura sigue siendo pública.
select ok(access_test.can('anon', 'read', 'leagues/30000000-0000-4000-8000-000000000001/gallery/a.png'),
          'sin sesión se puede leer');

select * from finish();
rollback;
