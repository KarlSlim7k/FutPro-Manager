-- Revierte 20261230070000_standings_rpc_and_media_upload_access.sql. Se ejecuta a
-- mano (SQL Editor o psql); esta carpeta no la aplica la CLI. Después:
--   npx supabase migration repair --status reverted 20261230070000 --linked
--
-- Deja las políticas y permisos como estaban antes, con sus accesos amplios: úsalo
-- solo si la migración rompe algo y mientras se corrige.
-- El bucket y la lectura pública no cambian (ya existían).

begin;

grant execute on function public.recalculate_season_standings(uuid) to public, anon, authenticated;

drop policy if exists "League media insert restricted" on storage.objects;

drop policy if exists "Authenticated upload league media" on storage.objects;
create policy "Authenticated upload league media"
on storage.objects
for insert
to authenticated
with check (bucket_id = 'league-media' and name like 'leagues/%');

drop policy if exists "Tutorials media insert restricted" on storage.objects;
create policy "Tutorials media insert restricted"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'league-media'
  and name like 'tutorials/%'
  and (
    public.is_super_admin()
    or exists (
      select 1 from public.league_members lm
      where lm.profile_id = auth.uid() and lm.role = 'league_admin'
    )
  )
);

drop policy if exists "League media update restricted" on storage.objects;
create policy "League media update restricted"
on storage.objects
for update
to authenticated
using (
  bucket_id = 'league-media'
  and (owner = auth.uid() or public.is_super_admin() or public.is_league_media_manager(name))
)
with check (
  bucket_id = 'league-media'
  and (owner = auth.uid() or public.is_super_admin() or public.is_league_media_manager(name))
);

drop policy if exists "League media delete restricted" on storage.objects;
create policy "League media delete restricted"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'league-media'
  and (owner = auth.uid() or public.is_super_admin() or public.is_league_media_manager(name))
);

drop function if exists public.can_upload_league_media(text);

commit;
