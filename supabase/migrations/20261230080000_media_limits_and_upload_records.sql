-- Dos accesos más amplios que los de la app:
--  1) el bucket league-media aceptaba cualquier tipo y tamaño de archivo;
--  2) un registro de media_uploads podía nombrar cualquier ruta, y "Borrar archivos
--     sin usar" borra las rutas registradas con la sesión de quien administra.
-- Reversión: supabase/rollback/ (mismo nombre de archivo).

-- ---------------------------------------------------------------------------
-- 1. Tipo y tamaño en league-media
-- ---------------------------------------------------------------------------
-- El bucket es uno para todo, así que este es el máximo de cualquier subida:
--   imágenes de la app (jpeg, png, webp): hasta 4 MiB, lo exige cada Server Action
--   material de tutoriales (webp, gif, mp4): hasta 8 MiB, según la guía de contenido
-- Sin SVG ni HTML. Storage compara el tipo que declara quien sube, no el contenido.
-- Si la app admite un tipo o un tamaño mayor, cambia esto en una migración nueva.
update storage.buckets
set
  file_size_limit = 8388608,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'video/mp4']
where id = 'league-media';

-- ---------------------------------------------------------------------------
-- 2. media_uploads solo registra archivos propios
-- ---------------------------------------------------------------------------
-- La app registra cada archivo justo después de subirlo (lib/media/upload-media.ts):
-- el registro debe nombrar un objeto que subió esa cuenta, dentro de la carpeta de
-- la liga indicada, o de su carpeta de avatar si no hay liga.
drop policy if exists "media_uploads_insert" on public.media_uploads;
create policy "media_uploads_insert"
on public.media_uploads
for insert
to authenticated
with check (
  uploaded_by = auth.uid()
  and (league_id is null or public.can_access_league(league_id) or public.is_super_admin())
  and bucket = 'league-media'
  and (
    (league_id is null and path like 'leagues/avatars/' || auth.uid()::text || '/%')
    or path like 'leagues/' || league_id::text || '/%'
  )
  and exists (
    select 1
    from storage.objects o
    where o.bucket_id = media_uploads.bucket
      and o.name = media_uploads.path
      and o.owner = auth.uid()
  )
);

-- La app no edita registros. Con la política anterior, quien creaba uno podía
-- cambiarle después la liga y la ruta.
drop policy if exists "media_uploads_update" on public.media_uploads;
