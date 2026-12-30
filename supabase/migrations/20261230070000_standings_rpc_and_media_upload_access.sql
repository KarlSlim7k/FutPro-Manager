-- Dos accesos más amplios que los de la app:
--  1) el recálculo de la tabla en la base se podía llamar por RPC, también sin sesión;
--  2) cualquier cuenta podía escribir en la carpeta de archivos de cualquier liga.
-- Además, trae al repositorio el bucket y la lectura pública, que solo existían en
-- el proyecto alojado. Reversión: supabase/rollback/ (mismo nombre de archivo).

-- ---------------------------------------------------------------------------
-- 1. public.recalculate_season_standings es interna
-- ---------------------------------------------------------------------------
-- La usa el trigger de matches (security definer, mismo dueño) y las migraciones.
-- La app recalcula con la sesión del usuario, bajo las políticas de standings, así
-- que ningún cliente necesita llamarla. No la recrees con drop + create: volvería
-- a quedar ejecutable para anon y authenticated.
revoke execute on function public.recalculate_season_standings(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Bucket league-media
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('league-media', 'league-media', true)
on conflict (id) do nothing;

drop policy if exists "Public read league media" on storage.objects;
create policy "Public read league media"
on storage.objects
for select
to public
using (bucket_id = 'league-media');

-- Dónde puede escribir la sesión actual. Cada caso repite la comprobación de la
-- Server Action que sube esa ruta:
--   leagues/<liga>/...                          quien administra la liga
--   leagues/<liga>/players/<jugador>/photo/...  además, cuerpo técnico de un equipo de la liga
--   leagues/<liga>/teams/<equipo>/logo/...      además, team_admin de ese equipo
--   leagues/avatars/<usuario>/...               la propia cuenta
--   tutorials/...                               solo super_admin (la app no sube ahí)
-- El super_admin puede escribir en cualquier ruta de leagues/ y tutorials/.
create or replace function public.can_upload_league_media(object_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  uuid_pattern constant text := '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$';
  parts text[];
  league uuid;
  entity uuid;
begin
  if auth.uid() is null or object_name is null then
    return false;
  end if;

  parts := storage.foldername(object_name);

  if parts[1] = 'tutorials' then
    return public.is_super_admin();
  end if;
  if parts[1] is distinct from 'leagues' then
    return false;
  end if;
  if public.is_super_admin() then
    return true;
  end if;

  if parts[2] = 'avatars' then
    return cardinality(parts) = 3 and parts[3] = auth.uid()::text;
  end if;

  if parts[2] is null or parts[2] !~ uuid_pattern then
    return false;
  end if;
  league := parts[2]::uuid;

  if public.can_manage_league(league) then
    return true;
  end if;

  if cardinality(parts) <> 5 or parts[4] !~ uuid_pattern then
    return false;
  end if;
  entity := parts[4]::uuid;

  if parts[3] = 'players' and parts[5] = 'photo' then
    return public.has_league_team_role(league, array['team_admin', 'coach']::public.app_role[])
      and exists (select 1 from public.players p where p.id = entity and p.league_id = league);
  end if;

  if parts[3] = 'teams' and parts[5] = 'logo' then
    return public.has_team_role(entity, array['team_admin']::public.app_role[])
      and exists (select 1 from public.teams t where t.id = entity and t.league_id = league);
  end if;

  return false;
end;
$$;

revoke all on function public.can_upload_league_media(text) from public, anon;
grant execute on function public.can_upload_league_media(text) to authenticated;

drop policy if exists "Authenticated upload league media" on storage.objects;
drop policy if exists "Tutorials media insert restricted" on storage.objects;
drop policy if exists "League media insert restricted" on storage.objects;
create policy "League media insert restricted"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'league-media'
  and public.can_upload_league_media(name)
);

-- Reemplazar, mover y borrar: quien administra la liga, o quien subió el archivo
-- mientras todavía pueda escribir en esa ruta (y en la de destino, si lo mueve).
drop policy if exists "League media update restricted" on storage.objects;
create policy "League media update restricted"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'league-media'
  and (
    public.is_league_media_manager(name)
    or (owner = auth.uid() and public.can_upload_league_media(name))
  )
)
with check (
  bucket_id = 'league-media'
  and (
    public.is_league_media_manager(name)
    or (owner = auth.uid() and public.can_upload_league_media(name))
  )
);

drop policy if exists "League media delete restricted" on storage.objects;
create policy "League media delete restricted"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'league-media'
  and (
    public.is_league_media_manager(name)
    or (owner = auth.uid() and public.can_upload_league_media(name))
  )
);
