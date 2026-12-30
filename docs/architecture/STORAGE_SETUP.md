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

- Logos: máximo `2 MB`. MIME permitidos: `image/jpeg`, `image/png`, `image/webp`, `image/svg+xml`.
- Foto de jugador: máximo `3 MB`. MIME permitidos: `image/jpeg`, `image/png`, `image/webp`.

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
