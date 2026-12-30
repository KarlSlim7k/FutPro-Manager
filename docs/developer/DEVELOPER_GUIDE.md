# Guía para Desarrolladores · FutPro Manager

Onboarding técnico para contribuir al código de FutPro Manager. Complementa —no reemplaza— la referencia técnica profunda:

* [Arquitectura](../architecture/ARCHITECTURE.md) · [Base de datos](../architecture/DATABASE.md) · [Infraestructura](../architecture/INFRASTRUCTURE.md) · [Roles y permisos](../architecture/ROLES_AND_PERMISSIONS.md) · [Storage](../architecture/STORAGE_SETUP.md)
* [Reglas de código](../guidelines/RULES.md) · [Sistema de diseño](../guidelines/DESIGN.md)

Comandos de verificación, mapa del código, convenciones y flujo de ramas están en [AGENTS.md](../../AGENTS.md).

---

## 1. Stack

| Capa | Tecnología |
|---|---|
| Framework | Next.js (App Router) + React + TypeScript |
| Estilos | Tailwind CSS v4 + componentes propios (patrón shadcn/ui) |
| Formularios | Formularios nativos y Server Actions; la validación va en el servidor |
| Backend | Server Components + Server Actions; `app/api` solo para cierre de sesión, búsqueda y webhooks de pago |
| Base de datos | Supabase PostgreSQL con RLS en todas las tablas de negocio |
| Auth | Supabase Auth (`auth.users` + tabla `profiles`) |
| Storage | Supabase Storage (bucket `league-media`) |
| Testing | Vitest + jsdom |
| Deploy | Vercel |

## 2. Setup local

Necesitas Node 22.22.2+, 24.15+ o 26+.

```bash
git clone https://github.com/KarlSlim7k/FutPro-Manager.git
cd FutPro-Manager
npm ci
cp .env.example .env.local   # completar credenciales
npm run dev                  # http://localhost:3000
```

### Variables de entorno

| Variable | Uso |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | URL del proyecto Supabase (requerida) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Clave anónima/publishable (requerida) |
| `NEXT_PUBLIC_SITE_URL` | URL base pública (metadata, OpenGraph y QR de credenciales). Producción: `https://futpro.ks7k.dev` |
| `NEXT_PUBLIC_CONTACT_EMAIL` | Correo público de contacto/soporte |
| `NEXT_PUBLIC_CDN_DOMAIN` | Opcional: dominio CDN para media (`resolveCdnMediaUrl`) |
| `NEXT_PUBLIC_SUPABASE_MEDIA_CDN_URL` | Opcional: alternativa a la anterior |
| `SUPABASE_SERVICE_ROLE_KEY` | Solo servidor: asigna el rol elegido al registrarse |

> ⚠️ `SUPABASE_SERVICE_ROLE_KEY` salta RLS: solo servidor, nunca en el navegador ni con prefijo `NEXT_PUBLIC_`. Hoy solo la usa `app/dashboard/layout.tsx` (mediante `lib/supabase/admin.ts`); usarla en otro sitio requiere permiso del dueño. Todo lo demás va con la sesión del usuario y RLS es la autoridad final. No subir `.env.local` a git.

### Base de datos

* Migraciones en `supabase/migrations/` (numeradas cronológicamente). La inicial es `0001_initial_schema.sql`.
* Aplicar migraciones con Supabase CLI (`supabase db push` o `supabase migration up` en el entorno correspondiente). Requiere permiso del dueño.
* Para probar con datos: `supabase/migrations/20260916090000_tercertiempo_seed.sql` (seed de liga de demostración).
* El primer `super_admin` se asigna **por SQL administrativo** sobre `profiles.global_role`.

### Correos de acceso

* Plantillas en `supabase/templates/` (el asunto es el `<title>`). Se copian a mano en Supabase, **Authentication → Emails**: `confirmation.html` en *Confirm sign up* y `recovery.html` en *Reset password*.
* Los enlaces usan `token_hash` y pasan por `/auth/callback`, así que funcionan en cualquier dispositivo. Siempre llevan al **Site URL**, también los que se piden desde un preview o en local.
* Primero se publica `/auth/callback` en producción y después se pegan las plantillas; al revés, los enlaces dan 404.

## 3. Estructura del repositorio

Ver el mapa del código en [AGENTS.md](../../AGENTS.md#mapa-del-código).

## 4. Mapa de módulos del dashboard

| Ruta | Módulo | Acceso |
|---|---|---|
| `/dashboard` | Inicio: KPIs, tendencias, widgets por rol | Autenticado |
| `/dashboard/leagues` (+ `new`, `admin`) | CRUD de ligas; `admin` = ciclo de vida global | league_admin / super_admin |
| `/dashboard/leagues/[slug]/seasons` | Temporadas por liga | league_admin |
| `…/teams` (+ `staff`, `roster`, `edit`) | Equipos, staff y plantilla | league_admin / team_admin / coach |
| `…/players` (+ `edit`, `registrations`) | Jugadores e inscripciones | league_admin / team_admin / coach |
| `…/venues` | Sedes | league_admin |
| `…/matches` (+ `result`, `events`, `cedula`, `referee`) | Partidos, resultados, eventos, cédula, designaciones | league_admin / referee / staff |
| `…/standings` | Tabla + recálculo manual e historial | league_admin |
| `…/members`, `…/audit`, `…/media` | Miembros, auditoría y multimedia por liga | league_admin |
| `/dashboard/matches` | Hub "Mis partidos asignados" (árbitro) + calendario | referee y demás |
| `/dashboard/teams`, `/dashboard/players` | Hubs de selección de liga + "Mis equipos" | staff |
| `/dashboard/profile` | Perfil, avatar y datos personales | Todos |
| `/dashboard/audit` | Auditoría global + export CSV | super_admin |
| `/dashboard/users` | Directorio y administración de usuarios | super_admin |
| `/dashboard/storage` | Gestión global de archivos | super_admin |
| `/dashboard/subscriptions` | Planes y suscripciones (licenciamiento manual) | super_admin |
| `/dashboard/notifications/broadcast` | Avisos globales por rol | super_admin |
| `/dashboard/contact-messages` | Bandeja del formulario público | super_admin |
| `/dashboard/types` | Referencia de catálogos | Autenticado |

## 5. Patrones clave (leer antes de codificar)

1. **Server Components por defecto.** Client Components solo para interacción (`"use client"`). Mutaciones **exclusivamente vía Server Actions** (`actions.ts` junto a la ruta).
2. **Permisos:** resuelve capacidades con `getLeaguePermissions` (`lib/permissions/league-permissions.ts`) y helpers de match; la UI **oculta** lo no permitido (fail-closed) y la server action **aborta** si se invoca sin permiso. RLS es la autoridad final.
3. **Auditoría best-effort:** usa `createAuditLog` (`lib/audit/`). Un fallo de auditoría nunca bloquea la operación de negocio. Catálogo de acciones en `AUDIT_ACTION_OPTIONS`. Además existen triggers SQL automáticos (`trg_auto_audit_log`) en `matches`, `match_events`, `match_officials`, `team_members` y `player_team_registrations`.
4. **Tipos:** todo dato de negocio tipado desde `types/database.ts`. No inventar shapes.
5. **Validación:** en la Server Action; los query params se validan en el servidor con allowlists (los valores inválidos se ignoran sin crash).
6. **Media:** uploads con recorte client-side (`cropAndResizeImage`) y presets por entidad (1:1 logos/avatares, 3:4 jugadores); URLs resueltas con `resolveCdnMediaUrl`.
7. **Fechas/moneda:** formatear con `Intl.DateTimeFormat("es-MX", …)`.
8. **Sin `service_role` nuevo, sin overengineering:** ver [RULES.md](../guidelines/RULES.md).
9. **Confirmaciones y modales:** `useConfirmDialog` y `Dialog`; ver [DESIGN.md](../guidelines/DESIGN.md).

## 6. Calidad

Los comandos de verificación están en [AGENTS.md](../../AGENTS.md#verificar); `npm run test:watch` deja las pruebas en modo watch.

Convenciones de PR: una intención por PR, pruebas para la lógica de dominio en `lib/`, sin commits directos a `main` y documentación afectada al día (ver [RULES.md](../guidelines/RULES.md)).

## 7. Despliegue

* **Vercel** conectado al repo `main`; variables de entorno configuradas en el proyecto.
* **Supabase**: proyecto cloud con migraciones aplicadas; Storage bucket `league-media` con políticas (ver [STORAGE_SETUP.md](../architecture/STORAGE_SETUP.md)).
* Vista pública con ISR/SSG: cuidar el comportamiento de revalidación al tocar rutas `liga/[slug]` (`revalidatePath` desde server actions).

## 8. Referencia rápida de seguridad

| Mecanismo | Dónde |
|---|---|
| RLS por tabla + helpers (`can_access_league`, `can_manage_league`, `can_manage_team`, `can_manage_match`) | `supabase/migrations/*` |
| Anti-escalamiento de `global_role` (trigger) | migración inicial |
| Restricción de scope de árbitro (`ensure_match_update_scope`) | migración `20260916071500` |
| Sincronización terna ↔ `matches.referee_id` (`sync_match_head_referee`) | migración `20260916065658` |
| Auditoría automática (`trg_auto_audit_log`) | migración `20260916073000` |
| Protección de logs de auditoría | migración `20260917010000` |
| RPCs de administración (usuarios, storage, media) | migraciones `2026091712/13/140000` |
