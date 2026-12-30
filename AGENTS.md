# FutPro Manager · guía para agentes

SaaS para ligas de fútbol amateur: Next.js (App Router), React, TypeScript, Tailwind v4 y Supabase (Auth, Postgres con RLS, Storage). Se despliega en Vercel; producción es <https://futpro.ks7k.dev>.

## Preparar

- Node 22.22.2+, 24.15+ o 26+ (lo exige `jsdom`).
- `npm ci`. Varias dependencias están en `"latest"`, así que `npm install` puede cambiar versiones y el lockfile.
- `npm run dev` necesita `.env.local` (copia de `.env.example`). Para verificar no hace falta.

## Verificar

| Comando | Qué hace | Cuándo |
|---|---|---|
| `npx vitest run <ruta del test>` | una prueba | mientras editas |
| `npm run verify:quick` | lint, tipos y todas las pruebas | antes de cada commit |
| `npm run verify` | lo anterior y el build | antes de entregar |

El build de `verify` usa un Supabase ficticio: no toca datos reales y los `ECONNREFUSED` del log son esperados. No hay CI, así que esta es la única comprobación.

## Mapa del código

| Dónde | Qué hay |
|---|---|
| `app/` | Rutas. Públicas: portada, `explorar/`, `ligas/`, `liga/[slug]/`, `credencial/`, `contacto/` y legales. Acceso: `login/`, `update-password/`, `auth/callback`. Panel: `dashboard/` |
| `app/**/actions.ts` | Server Actions: las mutaciones de datos y las subidas (solo el acceso va desde el navegador) |
| `app/api/` | Solo cierre de sesión, búsqueda y webhooks de pago |
| `components/<dominio>/` | Componentes por dominio |
| `components/ui/` | Primitivos reutilizables: búscalos aquí antes de crear uno |
| `lib/<dominio>/` | Lógica de dominio, con sus pruebas al lado |
| `lib/supabase/` | `server` (sesión y RLS), `client` (navegador), `public` (lecturas públicas sin cookies) |
| `lib/permissions/` | Capacidades por rol en liga y partido |
| `proxy.ts` | Sesión y redirecciones (el "middleware" de Next 16) |
| `types/database.ts` | Tipos del modelo de datos, mantenidos a mano |
| `supabase/migrations/` | Schema, RLS, triggers y seeds |

## Convenciones

- Texto de interfaz en español (es-MX); identificadores en inglés. Fechas y moneda con `Intl`.
- Server Components por defecto; `"use client"` solo donde haya interacción.
- Permisos: la interfaz oculta lo no permitido, la Server Action lo rechaza y RLS tiene la última palabra.
- Una migración que cree una tabla con RLS termina con `select public.guard_suspended_accounts();` (bloquea a las cuentas suspendidas).
- Auditoría con `createAuditLog` (`lib/audit/`): si falla, no bloquea la operación.
- Confirmaciones: `useConfirmDialog` (`components/ui/confirm-dialog.tsx`). Nunca `window.confirm`.
- Modales: `Dialog` (`components/ui/dialog.tsx`). Ejemplos de ambos en [DESIGN.md](./docs/guidelines/DESIGN.md).
- Logos y fotos pueden ser URLs externas y no hay `images.remotePatterns`: con `next/image` fallan. Usa `FallbackImage` (`components/ui/fallback-image.tsx`).
- Un origen externo nuevo también hay que permitirlo en la CSP de `next.config.js`.
- Pruebas junto al archivo. El entorno es Node; las de componentes empiezan con `// @vitest-environment jsdom`.

## Al trabajar

- Lee los archivos reales antes de concluir: la documentación puede estar atrasada y el schema no prueba que un módulo exista.
- Cambios mínimos, sin mezclar lo visual con backend, auth o permisos.
- Si `dev` o el build se detienen con un aviso de actualización de Next, repítelo para seguir y avisa al dueño. No actualices por tu cuenta.
- Al terminar, reporta los archivos modificados y las comprobaciones ejecutadas. No digas que probaste algo que no ejecutaste.

## Ramas y commits

- Se trabaja en `develop` (o en una rama que salga de ella) y se publica con un PR a `main`.
- **`main` es producción:** cada push o merge despliega.
- Commits pequeños con formato `tipo(ámbito): resumen`. Añade los archivos por ruta, sin `git add -A`: puede haber reportes locales sin ignorar.
- El repositorio es público: nada de claves, datos personales ni identificadores internos.

## Requiere permiso explícito del dueño

- `git push`, abrir o fusionar un PR, y cualquier operación que reescriba historia.
- Cambiar schema o RLS, ejecutar migraciones (`supabase db push`) y escribir o borrar datos de producción.
- Variables de entorno y secretos. La app no usa `service_role`; introducirlo requiere permiso (y nunca en el navegador ni con prefijo `NEXT_PUBLIC_`).
- Despliegues, DNS y configuración de Vercel o CI.
- Añadir o actualizar dependencias.

## Más detalle, solo si tu cambio lo toca

- [Reglas](./docs/guidelines/RULES.md), incluidas las de qué documentos actualizar.
- [Guía de desarrollo](./docs/developer/DEVELOPER_GUIDE.md): variables de entorno, rutas del panel y correos de acceso.
- [Arquitectura](./docs/architecture/ARCHITECTURE.md) · [Base de datos](./docs/architecture/DATABASE.md) · [Roles y permisos](./docs/architecture/ROLES_AND_PERMISSIONS.md) · [Storage](./docs/architecture/STORAGE_SETUP.md)
- [Estado por módulo](./docs/planning/IMPLEMENTATION_STATUS.md). El resto de `docs/planning/` y `docs/qa/` es historial.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
