# Storage Setup (Media Uploads MVP)

Fecha: 2026-05-19

Este documento describe el setup operativo de Supabase Storage para que Media Uploads MVP funcione end-to-end.

## Setup real verificado

- Fecha: 2026-05-19
- Proyecto Supabase: `wyntbcsgnbpznimcixqb`
- URL del proyecto: `https://wyntbcsgnbpznimcixqb.supabase.co`
- Bucket `league-media`: creado/verificado.
- Bucket público: `true`.
- Policy `Public read league media`: creada/verificada para `SELECT` con rol `public`.
- Policy `Authenticated upload league media`: creada/verificada para `INSERT` con rol `authenticated`.
- Condición de upload: `bucket_id = 'league-media'` y `name like 'leagues/%'`.
- Smoke test físico por Storage API: no ejecutado porque no hay sesión de usuario autenticado de la app disponible en este entorno.
- Validación segura ejecutada: lectura como `anon` sin error e inserción como `authenticated` bajo `leagues/storage-smoke-test/test.txt` dentro de transacción revertida. No quedaron objetos de prueba persistidos.

## Bucket requerido

- Nombre: `league-media`
- Tipo recomendado: **público** (si la app usa `getPublicUrl`).

## Entidades soportadas

- Logo de liga.
- Logo de equipo.
- Foto de jugador.

## Estructura de paths

- `leagues/{leagueId}/league/logo/{timestamp}-{safeFileName}`
- `leagues/{leagueId}/teams/{teamId}/logo/{timestamp}-{safeFileName}`
- `leagues/{leagueId}/players/{playerId}/photo/{timestamp}-{safeFileName}`

## Límites y MIME

La app valida tipo (`image/jpeg`, `image/png`, `image/webp`) y tamaño en cada Server Action:

| Subida | Máximo |
|---|---|
| Logo de liga y de equipo, avatar | `2 MB` |
| Foto de jugador | `3 MB` |
| Galería de la liga | `4 MB` por imagen, 10 por envío |

El bucket repite el límite en Storage (`supabase/migrations/20261230080000_media_limits_and_upload_records.sql`), también para quien llame a la API sin pasar por la app: `8 MiB` y además `image/gif` y `video/mp4`, que usa el material de [tutoriales](../guidelines/MODULO_TUTORIALES_CONTENT_GUIDE.md). No admite SVG ni HTML. Storage compara el tipo declarado, no el contenido. Si la app admite algo mayor o un tipo nuevo, cambia el bucket con otra migración (`lib/media/bucket-limits.test.ts` lo exige).

## Notas de seguridad

- Validar permisos de negocio en server actions antes de subir archivo.
- No usar `SUPABASE_SERVICE_ROLE_KEY` en este flujo.
- No exponer controles de upload en rutas públicas.
- No confiar solo en validación de cliente (`accept`); mantener validación server-side de MIME/tamaño.
- Revisar y probar RLS/policies de Storage en cada entorno (local/staging/prod).

## Bucket y políticas

La fuente es `supabase/migrations/20261230070000_standings_rpc_and_media_upload_access.sql`: crea el bucket, la lectura pública y quién puede escribir. No crees ni cambies políticas a mano en el Dashboard. La sección "Setup real verificado" es el registro de la instalación original y describe una política de subida que esta migración sustituye.

| Ruta en `league-media` | Quién puede subir |
|---|---|
| `leagues/{leagueId}/...` | super_admin y quien administra esa liga |
| `leagues/{leagueId}/players/{playerId}/photo/...` | además, team_admin o coach de un equipo de la liga |
| `leagues/{leagueId}/teams/{teamId}/logo/...` | además, team_admin de ese equipo |
| `leagues/avatars/{userId}/...` | la propia cuenta (y super_admin) |
| `tutorials/...` | super_admin |

Reemplazar, mover o borrar: quien administra la liga, o quien subió el archivo mientras su rol siga permitiendo esa ruta. La lectura es pública.

Si agregas una ruta nueva en la app, agrégala en `can_upload_league_media` con otra migración y en `supabase/tests/`.

## Registros en `media_uploads`

Solo se puede registrar un archivo que subió la propia cuenta, dentro de `leagues/{leagueId}/` de la liga indicada o, sin liga, de `leagues/avatars/{userId}/`. Los registros no se editan: "Borrar archivos sin usar" borra las rutas registradas.
