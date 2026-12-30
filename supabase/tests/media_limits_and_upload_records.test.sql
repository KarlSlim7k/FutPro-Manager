-- Límites del bucket league-media y quién puede registrar qué en media_uploads.
-- Solo contra Supabase local, con las migraciones aplicadas: npx supabase test db
-- Todo ocurre en una transacción que se deshace. El tipo y el tamaño de cada
-- archivo los aplica la API de Storage, así que aquí solo se comprueba su ajuste.
begin;
create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select no_plan();

-- Cuentas y datos inventados ------------------------------------------------
create schema record_test;
grant usage on schema record_test to authenticated;

create table record_test.actors (name text primary key, id uuid);
insert into record_test.actors (name, id)
select name, gen_random_uuid()
from unnest(array['super','admin_l','admin_p','coach','socio','nadie','suspendido']) as name;
grant select on record_test.actors to authenticated;

insert into auth.users (instance_id, id, aud, role, email)
select '00000000-0000-0000-0000-000000000000', id, 'authenticated', 'authenticated', name || '@record.invalid'
from record_test.actors;

create function record_test.uid(actor text) returns uuid language sql as
  $$ select id from record_test.actors where name = actor $$;

update public.profiles set global_role = 'super_admin' where id = record_test.uid('super');
update public.profiles set is_suspended = true where id = record_test.uid('suspendido');

insert into public.leagues (id, name, slug, is_public, status, created_by) values
  ('40000000-0000-4000-8000-000000000001', 'Liga L', 'record-l', true, 'active', record_test.uid('super')),
  ('40000000-0000-4000-8000-000000000002', 'Liga P', 'record-p', false, 'draft', record_test.uid('super'));

delete from public.league_members where league_id::text like '40000000-%';
insert into public.league_members (league_id, profile_id, role) values
  ('40000000-0000-4000-8000-000000000001', record_test.uid('admin_l'), 'league_admin'),
  ('40000000-0000-4000-8000-000000000002', record_test.uid('admin_p'), 'league_admin'),
  ('40000000-0000-4000-8000-000000000001', record_test.uid('coach'), 'viewer'),
  ('40000000-0000-4000-8000-000000000001', record_test.uid('socio'), 'viewer'),
  ('40000000-0000-4000-8000-000000000001', record_test.uid('suspendido'), 'league_admin');

-- Archivo ya subido por `owner`.
create function record_test.file(path text, owner text) returns text language sql as $$
  insert into storage.objects (bucket_id, name, owner, owner_id)
  values ('league-media', path, record_test.uid(owner), record_test.uid(owner)::text);
  select path;
$$;

-- Intenta registrar esa ruta con la sesión del actor y lo deshace.
create function record_test.can_record(actor text, league uuid, path text, bucket text default 'league-media', as_uploader text default null)
returns boolean language plpgsql as $$
declare
  actor_id uuid := record_test.uid(actor);
  uploader uuid := record_test.uid(coalesce(as_uploader, actor));
begin
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', actor_id, 'role', 'authenticated')::text, true);
    perform set_config('request.jwt.claim.sub', actor_id::text, true);
    perform set_config('role', 'authenticated', true);
    insert into public.media_uploads (league_id, uploaded_by, bucket, path, entity_type, size_bytes)
    values (league, uploader, bucket, path, 'league', 1);
    raise exception 'deshacer' using errcode = 'P0001';
  exception
    when raise_exception then return true;
    when insufficient_privilege then return false;
  end;
end;
$$;

-- Deja un registro propio e intenta apuntarlo a otra liga y ruta.
create function record_test.can_repoint(actor text, own_league uuid, own_path text, league uuid, path text)
returns boolean language plpgsql as $$
declare
  actor_id uuid := record_test.uid(actor);
  affected int;
begin
  begin
    insert into public.media_uploads (league_id, uploaded_by, bucket, path, entity_type, size_bytes)
    values (own_league, actor_id, 'league-media', own_path, 'league', 1);
    perform set_config('request.jwt.claims', json_build_object('sub', actor_id, 'role', 'authenticated')::text, true);
    perform set_config('request.jwt.claim.sub', actor_id::text, true);
    perform set_config('role', 'authenticated', true);
    update public.media_uploads m set league_id = league, path = can_repoint.path
    where m.bucket = 'league-media' and m.path = own_path;
    get diagnostics affected = row_count;
    raise exception 'deshacer' using errcode = 'P0001';
  exception
    when raise_exception then return affected > 0;
    when insufficient_privilege then return false;
  end;
end;
$$;
grant execute on all functions in schema record_test to authenticated;

-- Bucket -----------------------------------------------------------------------
select is((select file_size_limit from storage.buckets where id = 'league-media'), 8388608::bigint,
  'league-media admite hasta 8 MiB');
select set_eq(
  $$ select unnest(allowed_mime_types) from storage.buckets where id = 'league-media' $$,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4'],
  'league-media solo admite rasterizados y mp4');

-- Archivos de prueba -------------------------------------------------------------
select record_test.file(path, owner) from (values
  ('leagues/40000000-0000-4000-8000-000000000001/league/logo/super.png', 'super'),
  ('leagues/40000000-0000-4000-8000-000000000001/league/logo/admin.png', 'admin_l'),
  ('leagues/40000000-0000-4000-8000-000000000001/players/x/photo/coach.png', 'coach'),
  ('leagues/40000000-0000-4000-8000-000000000001/league/logo/suspendido.png', 'suspendido'),
  ('leagues/40000000-0000-4000-8000-000000000002/league/logo/super.png', 'super'),
  ('tutorials/record/paso-1.webp', 'super')
) as f(path, owner);
select record_test.file('leagues/avatars/' || record_test.uid(name) || '/a.png', name)
from record_test.actors;

create function record_test.avatar(actor text) returns text language sql as
  $$ select 'leagues/avatars/' || record_test.uid(actor) || '/a.png' $$;
grant execute on function record_test.avatar(text) to authenticated;

-- Lo que hace la app: registrar el archivo que se acaba de subir --------------
select ok(record_test.can_record('admin_l', '40000000-0000-4000-8000-000000000001', 'leagues/40000000-0000-4000-8000-000000000001/league/logo/admin.png'),
  'quien administra registra el archivo que subió');
select ok(record_test.can_record('coach', '40000000-0000-4000-8000-000000000001', 'leagues/40000000-0000-4000-8000-000000000001/players/x/photo/coach.png'),
  'el cuerpo técnico registra la foto que subió');
select ok(record_test.can_record('super', '40000000-0000-4000-8000-000000000002', 'leagues/40000000-0000-4000-8000-000000000002/league/logo/super.png'),
  'super_admin registra lo que subió en cualquier liga');
select ok(record_test.can_record(name, null, record_test.avatar(name)), name || ' registra su avatar')
from record_test.actors where name <> 'suspendido';

-- Rutas que no son suyas -------------------------------------------------------
select ok(not record_test.can_record('socio', '40000000-0000-4000-8000-000000000001', 'leagues/40000000-0000-4000-8000-000000000001/league/logo/super.png'),
  'un miembro no registra un archivo ajeno de su liga');
select ok(not record_test.can_record('admin_l', '40000000-0000-4000-8000-000000000001', 'leagues/40000000-0000-4000-8000-000000000001/players/x/photo/coach.png'),
  'quien administra no registra como propio un archivo que subió otra cuenta');
select ok(not record_test.can_record('socio', '40000000-0000-4000-8000-000000000001', 'leagues/40000000-0000-4000-8000-000000000002/league/logo/super.png'),
  'un miembro no registra un archivo de otra liga');
select ok(not record_test.can_record('socio', '40000000-0000-4000-8000-000000000001', 'tutorials/record/paso-1.webp'),
  'un miembro no registra un tutorial');
select ok(not record_test.can_record('socio', null, 'leagues/40000000-0000-4000-8000-000000000001/league/logo/super.png'),
  'sin liga tampoco registra un archivo ajeno');
select ok(not record_test.can_record('admin_p', '40000000-0000-4000-8000-000000000002', 'leagues/40000000-0000-4000-8000-000000000001/league/logo/admin.png'),
  'otra liga no registra como suyo un archivo de L');
select ok(not record_test.can_record('super', '40000000-0000-4000-8000-000000000001', 'tutorials/record/paso-1.webp'),
  'ni super_admin registra un tutorial como archivo de una liga');

-- Archivo propio, pero en la carpeta equivocada ---------------------------------
select ok(not record_test.can_record('socio', '40000000-0000-4000-8000-000000000001', record_test.avatar('socio')),
  'el avatar propio no se registra como archivo de una liga');
select ok(not record_test.can_record('admin_l', null, 'leagues/40000000-0000-4000-8000-000000000001/league/logo/admin.png'),
  'un archivo de liga no se registra sin liga');
select ok(not record_test.can_record('admin_l', '40000000-0000-4000-8000-000000000001', 'leagues/40000000-0000-4000-8000-000000000001/league/logo/admin.png', 'otro'),
  'solo se registran archivos de league-media');
select ok(not record_test.can_record('admin_l', '40000000-0000-4000-8000-000000000001', 'leagues/40000000-0000-4000-8000-000000000001/league/logo/no-existe.png'),
  'no se registra una ruta sin archivo');

-- Condiciones que ya existían ----------------------------------------------------
select ok(not record_test.can_record('nadie', '40000000-0000-4000-8000-000000000001', 'leagues/40000000-0000-4000-8000-000000000001/league/logo/admin.png', 'league-media', 'admin_l'),
  'nadie registra a nombre de otra cuenta');
select ok(not record_test.can_record('suspendido', '40000000-0000-4000-8000-000000000001', 'leagues/40000000-0000-4000-8000-000000000001/league/logo/suspendido.png'),
  'una cuenta suspendida no registra');

-- Cambiar un registro ----------------------------------------------------------
select ok(not record_test.can_repoint('nadie', null, record_test.avatar('nadie'),
    '40000000-0000-4000-8000-000000000001', 'leagues/40000000-0000-4000-8000-000000000001/league/logo/admin.png'),
  'una cuenta sin liga no mueve su registro a una liga ajena');
select ok(not record_test.can_repoint('socio', '40000000-0000-4000-8000-000000000001', record_test.avatar('socio'),
    '40000000-0000-4000-8000-000000000001', 'leagues/40000000-0000-4000-8000-000000000001/league/logo/admin.png'),
  'un miembro no cambia la ruta de su registro');
select is(
  (select count(*) from pg_policies where schemaname = 'public' and tablename = 'media_uploads' and cmd = 'UPDATE'),
  0::bigint,
  'ninguna política permite editar registros');

select * from finish();
rollback;
