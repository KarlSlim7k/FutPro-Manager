-- Revierte 20261230080000_media_limits_and_upload_records.sql. Se ejecuta a mano
-- (SQL Editor o psql); esta carpeta no la aplica la CLI. Después:
--   npx supabase migration repair --status reverted 20261230080000 --linked
--
-- Deja el bucket sin límites y las políticas como estaban antes, con sus accesos
-- amplios: úsalo solo si la migración rompe algo y mientras se corrige.

begin;

update storage.buckets
set file_size_limit = null, allowed_mime_types = null
where id = 'league-media';

drop policy if exists "media_uploads_insert" on public.media_uploads;
create policy "media_uploads_insert"
on public.media_uploads
for insert
to authenticated
with check (
  uploaded_by = auth.uid()
  and (league_id is null or public.can_access_league(league_id) or public.is_super_admin())
);

drop policy if exists "media_uploads_update" on public.media_uploads;
create policy "media_uploads_update"
on public.media_uploads
for update
to authenticated
using (
  uploaded_by = auth.uid()
  or (league_id is not null and public.can_manage_league(league_id))
  or public.is_super_admin()
)
with check (
  uploaded_by = auth.uid()
  or (league_id is not null and public.can_manage_league(league_id))
  or public.is_super_admin()
);

commit;
