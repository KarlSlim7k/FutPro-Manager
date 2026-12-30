# Patrocinadores Internos y Personalización de Reportes / Gráficos — Investigación y SPEC

> **Estado:** Investigación y SPEC para ejecución posterior (NO implementar todavía; ejecutar después del rediseño público 1:1 en [SOCIAL_SHARING_OG_1X1_SPEC.md](./SOCIAL_SHARING_OG_1X1_SPEC.md)).  
> **Ámbito:** Dashboard privado (`league_admin`, `team_admin`, `coach`, `referee`, `super_admin`), gestión de patrocinadores de liga y equipo, reportes imprimibles/PDF y kits gráficos internos descargables.

---

## 1. Problema y objetivo

En las ligas de fútbol amateur, los **patrocinadores locales** (negocios regionales, talleres, tiendas deportivas, restaurantes, marcas locales) financian el torneo, el arbitraje y los uniformes de los clubes. Hoy FutPro Manager:
- No cuenta con un módulo para registrar patrocinadores ni a nivel de **liga** ni a nivel de **equipo**.
- Los reportes y salidas internas existentes (cédula arbitral imprimible, credenciales de jugador, exportación CSV de auditoría, tarjeta de partido en dashboard) no admiten co-branding ni personalización visual.

**Objetivo:** Diseñar un sistema interno limpio y multi-tenant que permita a cada **liga** y a cada **equipo** gestionar sus propios patrocinadores y generar **reportes y gráficos personalizados** (para juntas de delegados, difusión oficial en grupos/redes y documentación impresa) sin romper el diseño ni mezclar el ámbito privado con el portal público base.

---

## 2. Separación de responsabilidades: Público vs. Privado/Interno

| Dimensión | Portal Público (`SOCIAL_SHARING_OG_1X1_SPEC.md`) | Ámbito Interno / Reportes (este SPEC) |
|---|---|---|
| **Audiencia** | Aficionados, buscadores, previews de enlaces. | Directivos de liga, delegados de club, cuerpo técnico, árbitros. |
| **Patrocinadores** | Sin patrocinadores en la fase base (estética limpia FutPro; en futuro opcional por plan comercial si el producto lo decide). | **Sí:** patrocinadores de liga y de equipo configurables por pieza. |
| **Personalización** | Automática según entidad y colores base. | Plantillas seleccionables, presets de color, activación de sponsors por tipo de reporte/gráfico. |
| **Formatos de salida** | `1:1` (`1080×1080`) para OG/enlaces y descarga rápida. | `1:1` (post), `4:5` / `9:16` (stories/estados), **impresión / PDF** (cédula, tabla por jornada, disciplina, credenciales). |

---

## 3. Modelo de datos propuesto (PostgreSQL / Supabase)

### 3.1 Tabla `sponsors`
Un solo modelo limpio que cubre tanto patrocinadores de **liga** (`team_id IS NULL`) como de **equipo** (`team_id IS NOT NULL`):

```sql
CREATE TABLE public.sponsors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  league_id uuid NOT NULL REFERENCES public.leagues(id) ON DELETE CASCADE,
  team_id uuid NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  name text NOT NULL,
  tier text NOT NULL DEFAULT 'partner'
    CHECK (tier IN ('title', 'main', 'partner')),
  logo_url text NOT NULL,
  logo_monochrome_url text NULL,
  website_url text NULL,
  placement_scopes text[] NOT NULL DEFAULT ARRAY['match_cards', 'reports'],
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  starts_at date NULL,
  ends_at date NULL,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
```

- **Integridad multi-tenant por trigger:** si `team_id IS NOT NULL`, verificar que `teams.league_id = NEW.league_id`.
- **Niveles (`tier`):**
  - `title` (máx. 1 activo por liga o por equipo): aparece como *«Presentado por [Logo]»* en el encabezado.
  - `main`: patrocinadores principales, mayor tamaño en la tira inferior.
  - `partner`: patrocinadores secundarios en la tira inferior.
- **`placement_scopes` permitidos:**
  - `match_cards` (tarjetas de jornada / resultado)
  - `standings_cards` (tabla de posiciones y líderes)
  - `team_cards` (convocatorias, alineaciones y ficha de club)
  - `cedula` (cédula arbitral impresa/PDF)
  - `credentials` (credenciales de jugador)
  - `reports` (reportes internos PDF/imprimibles de jornada/disciplina)
- **Vigencia automática:** las consultas de render filtran `is_active = true` y `(starts_at IS NULL OR starts_at <= current_date) AND (ends_at IS NULL OR ends_at >= current_date)`.

### 3.2 Configuración de marca para reportes (`brand_settings` o columnas en `leagues` / `teams`)
`teams` ya cuenta con `primary_color` y `secondary_color` (`types/database.ts`). Para personalización interna consistente se propone una tabla ligera `entity_brand_settings` (o JSONB tipado con Zod) con:
- `league_id` (y `team_id` nullable).
- `primary_color`, `secondary_color` (para ligas, igual que equipos).
- `report_theme`: `'dark_pitch' | 'light_editorial' | 'brand_accent'`.
- `sponsor_bar_style`: `'monochrome' | 'full_color_pills'`.
- `show_futpro_watermark`: booleano controlado por plan comercial (`subscription_plans`).
- `custom_footer_text`: texto institucional breve (ej. *"Liga Municipal de Perote · Temporada Apertura 2026"*).

### 3.3 Storage (`league-media`)
Reutilizar el bucket existente `league-media` (sin crear bucket nuevo), con prefijos aislados y validación en subida:
- Liga: `leagues/{leagueId}/sponsors/{sponsorId}.{png|webp|svg}`
- Equipo: `leagues/{leagueId}/teams/{teamId}/sponsors/{sponsorId}.{png|webp|svg}`
- Validaciones: fondo transparente recomendado (PNG/WebP), tamaño máx. 2 MB, limpieza integrada en la consola de `/media` (actualizar `media-cleanup` para marcar `sponsors.logo_url` y `logo_monochrome_url` como archivos en uso).

---

## 4. Seguridad, permisos RBAC y RLS (fail-closed)

| Rol | Patrocinadores de Liga (`team_id IS NULL`) | Patrocinadores de Equipo (`team_id = su equipo`) | Generación de Reportes / Gráficos |
|---|---|---|---|
| `super_admin` | CRUD completo | CRUD completo | Todos |
| `league_admin` | CRUD completo en su liga | Lectura + desactivar/moderar en su liga | Todos los de su liga |
| `team_admin` | Solo lectura (activos) | CRUD completo solo de su equipo | Gráficos/reportes de su equipo |
| `coach` | Solo lectura (activos) | Solo lectura (activos) | Convocatorias, alineaciones y tarjetas de su equipo |
| `referee` | Solo lectura (activos) | Sin acceso | Cédula oficial impresa/PDF de partidos asignados |
| `viewer` | Sin acceso interno | Sin acceso interno | Sin acceso interno |

- **Auditoría:** registrar `sponsor.created`, `sponsor.updated`, `sponsor.deleted` y `brand_settings.updated` en `audit_logs`.
- **Regla anti-colisión Liga vs. Equipo:**
  - Piezas institucionales de **Liga** (tabla general, líderes, jornada completa, cédula arbitral, reporte disciplinario de liga) → usan **solo patrocinadores de Liga**.
  - Piezas de **Equipo** (convocatoria, pizarra/alineación, ficha de partido desde el club, reporte de cooperacha/plantilla) → usan **patrocinadores del Equipo** + escudo/nombre institucional de la Liga (sin mezclar dos tiras de sponsors que saturen la gráfica).

---

## 5. Reglas de diseño profesional para patrocinadores

Basado en mejores prácticas de diseño deportivo y co-branding:

1. **Regla de espacio limpio («Clear Space»):**
   - La franja de patrocinadores vive en una banda dedicada separada por una línea divisoria (`1 px`) o cambio sutil de tono. Nunca se superpone sobre escudos, rostros, marcadores ni zona de firmas de la cédula.
2. **Coherencia cromática (Regla Monocromática):**
   - Mezclar 5 logos a todo color con fondos blancos distintos arruina el diseño.
   - **Preferido:** usar `logo_monochrome_url` (versión blanca sobre fondo oscuro o negra sobre reporte impreso blanco) a opacidad ~85–90%.
   - **Fallback si el patrocinador solo entrega logo a color:** mostrarlo dentro de cápsulas uniformes con altura fija (`36–44 px`), padding equilibrado y fondo claro suave (`#f6f4ef`), manteniendo alineación óptica.
3. **Límites de densidad:**
   - Máximo **1** patrocinador `title` en cabecera (*«Presentado por»*).
   - Máximo **4 a 6** patrocinadores visibles por tira en gráficos `1:1` / `4:5` (ordenados por `tier` y `display_order`); en reportes PDF A4/Carta hasta 6 en pie de página.
4. **Legibilidad en impresión (Cédula y Reportes):**
   - Para reportes en papel (`@media print` / PDF), usar estilo claro de bajo consumo de tinta (escala de grises o acento mínimo) y reservar altura fija del footer para no provocar saltos de página no deseados.

---

## 6. Catálogo de reportes y gráficos internos personalizables

### 6.1 Estudio / Kit de Gráficos Descargables (desde Dashboard)
Reutiliza el motor `lib/og/*` (Satori + `sharp`) en endpoints autenticados (`/api/dashboard/leagues/[slug]/graphics/...`) con selección de formato (`1:1` post, `4:5` feed vertical, `9:16` estados/stories):
1. **Gráfico de Partido (Matchday / Resultado Final):** reemplaza y potencia `MatchShareCard` en `/dashboard/leagues/[slug]/matches/[matchId]` con opción de activar/desactivar patrocinadores de liga o equipo.
2. **Gráfico de Tabla de Posiciones:** desde `/dashboard/leagues/[slug]/standings` (Top 8 o tabla completa paginada con tira de patrocinadores de liga).
3. **Gráfico de Goleadores / Líderes:** desde estadísticas de temporada.
4. **Gráfico de Convocatoria / Alineación:** desde `/teams/[teamSlug]/callups` y `/teams/[teamSlug]/tactics` con patrocinadores del **club**.

### 6.2 Reportes Operativos Imprimibles / PDF
1. **Cédula Arbitral Oficial** (`/matches/[matchId]/cedula`): añadir cabecera con logo de liga + `title` sponsor opcional y franja discreta de patrocinadores de liga al pie (respetando líneas de firma).
2. **Credenciales de Jugador** (`player-credential-card.tsx`): espacio reservado de patrocinador oficial (de liga o de equipo según configuración).
3. **Reporte de Jornada / Junta de Delegados (nuevo):** vista imprimible/PDF con tabla de posiciones, resultados de la jornada, tabla de goleo y sancionados/tarjetas de disciplina, con membrete y patrocinadores de liga.

---

## 7. Rutas y módulos propuestos (al ejecutar)

- **Gestión de patrocinadores de liga:** `/dashboard/leagues/[slug]/sponsors` (CRUD, subida de logo + logo monocromático, orden, vigencia, alcances y vista previa de tira).
- **Gestión de patrocinadores de equipo:** `/dashboard/leagues/[slug]/teams/[teamSlug]/sponsors` (mismo componente reutilizable filtrado por `team_id`).
- **Personalización visual / Estudio de gráficos:** `/dashboard/leagues/[slug]/brand` (o pestaña dentro de configuración de liga/equipo) con preview en vivo de una tarjeta de muestra.
- **Integración en limpieza de media:** registrar referencias de `sponsors` en `app/dashboard/leagues/[slug]/media/actions.ts` para que nunca se borren logos activos como «huérfanos».

---

## 8. Plan de ejecución sugerido (fases posteriores)

1. **Fase A — Base de datos, Storage y CRUD:** migración `sponsors` + `entity_brand_settings`, triggers multi-tenant, RLS fail-closed, protección en limpieza de `/media` y pantallas de gestión para liga y equipo.
2. **Fase B — Integración en gráficos internos:** conectar `sponsors` al motor `lib/og/*` en endpoints autenticados del dashboard (`Matchday`, `Resultado`, `Tabla`, `Convocatoria`) con selector `1:1` / `4:5` / `9:16`.
3. **Fase C — Reportes imprimibles/PDF:** integrar co-branding en cédula arbitral, credenciales y nuevo reporte ejecutivo de jornada/disciplina.
4. **Fase D — Reglas comerciales SaaS (opcional):** vincular límites de patrocinadores y remoción de marca de agua a `subscription_plans`.

---

## 9. Decisiones abiertas antes de ejecutar

| Decisión | Opciones | Impacto |
|---|---|---|
| Límites por plan SaaS | Gratis: 0–1 sponsor / Pro: hasta 6 + sin marca de agua / Ilimitado para todos en piloto | `subscription_plans`, UI de upsell |
| Patrocinadores en portal público | Mantener solo internos (default) vs. habilitar `title` sponsor de liga en portal público | Alcance de `SOCIAL_SHARING_OG_1X1_SPEC.md` |
| Motor PDF de reportes | Vista HTML con `@media print` (cero dependencias, como cédula actual) vs. PDF server-side (`@react-pdf/renderer`) | Complejidad, peso del bundle, fidelidad de impresión |
| Logo monocromático | Subida manual de versión blanca/negra vs. filtro automático CSS/Sharp al subir | UX de carga para ligas sin diseñador |
