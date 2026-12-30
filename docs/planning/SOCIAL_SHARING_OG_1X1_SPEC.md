# Compartir Enlaces Públicos y Tarjetas Dinámicas 1:1 — Investigación y SPEC

> **Estado:** Implementado en `develop` (Fases 1–4 completadas; pendiente validación final en scrapers externos tras deploy).  
> **Ámbito:** Portal público (`app/`, `app/liga/[slug]/**`), generación dinámica de tarjetas OpenGraph/Social (`next/og`) y componentes de compartir.  
> **Relacionado:** [Patrocinadores y Reportes Internos Personalizables](./SPONSORS_AND_CUSTOM_REPORTS_SPEC.md) (fase posterior para el ámbito privado/dashboard).

---

## 1. Objetivo

Lograr que **cada enlace compartido del portal público** (portada, liga, partido, tabla de posiciones, estadísticas/goleo, equipo, jugador, calendario y quiniela) muestre automáticamente una **imagen personalizada, contextual y profesional en formato 1:1**, coherente con la identidad visual pública de FutPro Manager, y ofrecer controles claros para compartir enlace o descargar/enviar la tarjeta desde cualquier vista pública.

---

## 2. Diagnóstico del estado actual (auditoría del código)

### 2.1 Bug crítico: las imágenes dinámicas OG están anuladas
En Next.js App Router, declarar `openGraph.images` o `twitter.images` en `metadata` / `generateMetadata` **sobrescribe** el archivo `opengraph-image.tsx` de la ruta. Hoy ocurre en casi todo el portal público:

- `app/layout.tsx` (L45–54): fija `openGraph.images` y `twitter.images` a `/og/futpro-manager.jpg`.
- `app/page.tsx`, `app/liga/[slug]/page.tsx`, `app/liga/[slug]/matches/[matchId]/page.tsx`, `app/liga/[slug]/teams/[teamSlug]/page.tsx`, `app/liga/[slug]/players/[playerId]/page.tsx`, `app/liga/[slug]/standings/page.tsx`, `app/liga/[slug]/matches/page.tsx`, `app/liga/[slug]/quiniela/page.tsx`: todos hardcodean `/og/futpro-manager.jpg` y casi todos usan `twitter: { card: "summary" }`.
- **Resultado:** los 6 archivos `opengraph-image.tsx` existentes (salvo `/stats`) nunca se usan al compartir enlaces reales.

### 2.2 Rutas públicas sin tarjeta OG propia
Actualmente solo existen 6 `opengraph-image.tsx` (`/`, `/liga/[slug]`, `/matches/[matchId]`, `/teams/[teamSlug]`, `/players/[playerId]`, `/stats`). Faltan:
- `/liga/[slug]/standings` (Tabla de posiciones — uno de los enlaces más compartidos en WhatsApp).
- `/liga/[slug]/matches` (Calendario / Jornada).
- `/liga/[slug]/teams` (Directorio de clubes).
- `/liga/[slug]/quiniela` (Quiniela de aficionados).
- `/explorar` (Explorador de ligas).

### 2.3 Fallas de datos, robustez y diseño en los `opengraph-image.tsx` actuales
1. **Formato y estética desactualizados:** usan `1200×630` con un gradiente verde genérico (`#064e3b`/`#022c22`) que no coincide con el sistema visual público de `app/globals.css` («cancha de tierra, línea de cal», `#161513` / `#1c1a18` / `#efe9de` / `#12a678`).
2. **Sin tipografía de marca:** no cargan `Bricolage Grotesque` ni `Inter` en `ImageResponse({ fonts })`, por lo que Satori cae al fallback genérico.
3. **Bugs de consulta multi-tenant y datos:**
   - `teams/[teamSlug]/opengraph-image.tsx` y `players/[playerId]/opengraph-image.tsx` consultan sin filtrar por `league_id` (posible colisión entre ligas con el mismo `teamSlug`).
   - `matches/[matchId]/opengraph-image.tsx` no valida `league_id` y usa `match?.home_score ?? 0`, mostrando `0 : 0` incluso cuando el marcador es `null` (datos parciales).
   - `stats/opengraph-image.tsx` no consulta líderes reales (muestra solo texto estático).
4. **Riesgo de error 500 por imágenes externas:** se pasa `logo_url`/`photo_url` directo al `<img src>` de Satori sin timeout ni fallback; si una imagen remota tarda, devuelve 404 o viene en formato no soportado, falla toda la generación.
5. **Canvas duplicado de baja calidad:** `components/social/match-share-card.tsx` dibuja un `<canvas>` 2D de `1200×630` en cliente sin escudos, sin fuentes de marca y distinto a la tarjeta OG.

### 2.4 Controles de compartir incompletos en UI
- `lib/social/share-formatter.ts` ya tiene `formatStandingsShareText` y `formatTopScorerShareText`, pero **no están conectados** a `/standings` ni `/stats`.
- Faltan botones/menús de compartir en `/players/[playerId]`, `/standings`, `/stats`, `/matches` y `/teams`.

---

## 3. Investigación: Formato 1:1, comportamiento por red y diseño profesional

### 3.1 Comportamiento real de imágenes 1:1 (`1080×1080`) al compartir enlaces

| Plataforma | Cómo presenta `og:image` 1:1 (`1080×1080`) | Restricción clave |
|---|---|---|
| **WhatsApp** (principal canal amateur en MX) | Muestra miniatura/tarjeta cuadrada limpia y es ideal al compartir también como imagen adjunta o en estados/grupos. | **Límite estricto ~300 KB**: si el PNG supera ~300 KB, WhatsApp suele descartar la vista previa por completo. Caché agresivo por URL. |
| **Instagram / Estados de WhatsApp** | Formato nativo del feed cuadrado (`1080×1080`) para descarga/publicación directa. | Margen de seguridad exterior de 64–80 px contra recortes de UI. |
| **X (Twitter)** | Con `card: "summary"` muestra miniatura 1:1 fiel; con `summary_large_image` recorta al centro en proporción ~1.91:1. | Usar zona segura central evita cortes sea cual sea la tarjeta. |
| **Facebook / LinkedIn** | Tienden a recortar verticalmente al centro (`~1.91:1`) o mostrar tarjeta lateral cuadrada. | Todo el contenido protagonista debe vivir en la franja central. |
| **Telegram / iMessage** | Muestran vista cuadrada limpia cuando se declaran `og:image:width` y `og:image:height` explícitos. | Requiere URL absoluta (`metadataBase` configurado con dominio real). |

### 3.2 Estrategia de retícula «1:1 con Zona Segura Central (Nested Safe Zone)»
Para que **una sola imagen profesional 1:1 (`1080×1080 px`)** funcione tanto al compartirse como enlace (incluso en plataformas que recortan a 1.91:1) como al descargarse para WhatsApp/Instagram:

```txt
┌──────────────────────────────────────────────┐  y = 0
│  Franja Superior (0 – 240 px)                │  ← Contexto secundario:
│  Marca / Liga + Temporada / Badge de sección │    si Facebook/X recorta,
├──────────────────────────────────────────────┤  y = 240
│                                              │
│   ZONA SEGURA CENTRAL (1080 × 600 px)        │  ← PROTAGONISTA (100% visible
│   Padding lateral: 72 px                     │    en 1:1 y en recorte 1.91:1):
│   • Partido: Escudos + Marcador/VS + Fecha   │    escudos, marcador, podio,
│   • Tabla: Top 5 real                        │    foto/nombre de jugador, etc.
│   • Equipo/Jugador: Escudo/Foto + Nombre     │
│                                              │
├──────────────────────────────────────────────┤  y = 840
│  Franja Inferior (840 – 1080 px)             │  ← Detalles extra (goleadores,
│  Métricas secundarias + URL futpro.ks7k.dev  │    sede, pie de marca).
└──────────────────────────────────────────────┘  y = 1080
```

### 3.3 Principios de diseño editorial deportivo («Cancha y Cal»)
Alineado a `app/globals.css` y a referentes profesionales de gráficas deportivas:

1. **Paleta y contraste (optimizada también para peso PNG < 300 KB):**
   - Fondo base sólido `#12110f` (`--color-pub-deep`) y superficie de tarjeta `#1c1a18` (`--color-pub-card`) con líneas geométricas sutiles estilo línea de cal (`rgba(239, 233, 222, 0.12)`).
   - **Evitar gradientes radiales complejos y `box-shadow` pesados:** destruyen la compresión PNG y disparan el peso por encima del límite de WhatsApp.
   - Tinta principal `#efe9de`, secundaria `#aaa398`, acento `#12a678` (o `primary_color` del equipo en ficha de equipo, validando contraste mínimo WCAG AA; si no cumple, cae a `#12a678`).
   - Estados semánticos claros: En vivo `#f0867f`, Finalizado `#12a678`, Programado `#e0b252`.
2. **Tipografía embebida real (máximo 2 familias, `.ttf`/`.woff` locales o cacheados):**
   - **Display:** `Bricolage Grotesque` (700/800) para marcadores (`120–144 px`), titulares (`56–72 px`) y posiciones.
   - **UI/Datos:** `Inter` (500/600/700) para nombres de equipo, fechas, tablas y etiquetas, siempre con cifras alineadas.
3. **Tratamiento de escudos y fotos:**
   - Contenedor neutro con borde sutil (`#262421` o placa clara `#f6f4ef` para escudos con trazo oscuro) y padding interno fijo para que logos irregulares siempre se vean ordenados.
   - Fallback tipográfico limpio (iniciales en placa geométrica) si no hay imagen o falla la descarga.
4. **Prueba de miniatura («Thumbnail Test»):**
   - Cada tarjeta debe leerse sin esfuerzo escalada a `240×240 px` (tamaño real en un chat de WhatsApp): máximo 3 niveles de jerarquía, sin párrafos largos ni cajas saturadas.

### 3.4 Optimización técnica para Satori (`next/og`) y peso < 300 KB
- **Runtime:** `nodejs` (permite compresión post-render con `sharp` si un PNG con foto/escudos supera ~240 KB, o emitir PNG palette / JPEG q=85 cuando sea necesario).
- **Fuentes:** módulo compartido `lib/og/fonts.ts` con caché en memoria por instancia y archivos `.ttf` versionados en el repo (evita latencia o fallos de red contra Google Fonts).
- **Imágenes externas seguras (`lib/og/fetch-image.ts`):** descarga con `AbortController` (timeout máx. 2000 ms), verificación de `content-type` y conversión a Data URI base64 (y redimensionado/conversión de WebP a PNG vía `sharp` si Satori no lo soporta). Ante error, retorna `null` y se dibuja el fallback.
- **Caché HTTP e invalidación:**
  - `Cache-Control: public, max-age=300, s-maxage=3600, stale-while-revalidate=86400` (menor en partidos `in_progress`: `s-maxage=60`).
  - Versionado por `updated_at` cuando se referencia la imagen vía URL o `revalidate` en el segmento para vencer el caché agresivo de WhatsApp tras actualizar un marcador.

---

## 4. Catálogo de tarjetas públicas 1:1 a implementar

| Ruta | Contenido en Zona Segura Central (`1080×600`) | Franja Superior / Inferior | Datos reales desde Supabase |
|---|---|---|---|
| `/` y `/explorar` | Titular corto de FutPro Manager + 3 indicadores clave | Logotipo / `futpro.ks7k.dev` | Conteo público de ligas/equipos activos (fallback estático si falla). |
| `/liga/[slug]` | Escudo de liga + Nombre + Temporada activa | Ubicación (`formatLocation`) / Conteo equipos y partidos + URL | `leagues`, `seasons` activa, counts. |
| `/liga/[slug]/matches/[matchId]` | Escudo Local + **Marcador** (o `VS` + fecha/hora) + Escudo Visitante + Nombres | Liga + Jornada + Badge de estado / Sede + hasta 3 goles clave (si finalizado) | `matches` (filtrado por `league_id`), `teams`, `venues`, `match_events` (goles). Maneja scores `null` sin inventar `0-0`. |
| `/liga/[slug]/standings` | **Top 5 real** (Pos, Escudo/Inicial, Equipo, PJ, DG, PTS) | Liga + «Tabla de Posiciones» + Temporada / Total de equipos + URL | `standings` (temporada activa, orden oficial). |
| `/liga/[slug]/stats` | **Top 3 Goleadores reales** (nombre, equipo, goles) + tarjeta resumen (asistencias o valla invicta) | Liga + «Líderes de Temporada» / URL | Queries existentes de `lib/stats` para temporada activa. |
| `/liga/[slug]/teams/[teamSlug]` | Escudo grande + Nombre del club + 3 cifras clave (Posición, PTS, PJ) | Liga + «Club Oficial» (acento con `primary_color` seguro) / Temporada + URL | `teams` (filtrado por `league_id`), `standings` del club. |
| `/liga/[slug]/players/[playerId]` | Foto del jugador + Nombre + Club y Dorsal | Liga + Posición / Goles y partidos jugados + URL | `players` (filtrado por `league_id`), `player_team_registrations` activa, eventos. |
| `/liga/[slug]/matches` | Lista compacta de hasta **4 partidos destacados** de la jornada actual | Liga + «Calendario / Jornada X» / URL | `matches` de la jornada más cercana/activa. |
| `/liga/[slug]/quiniela` | «Quiniela de la Afición» + Jornada activa + 2–3 partidos muestra | Liga + «Gratis» / CTA + URL | `leagues`, jornada próxima. |

---

## 5. Experiencia de compartir en el portal público

### 5.1 Corrección de metadatos (`generateMetadata` / `metadata`)
- Eliminar `openGraph.images` y `twitter.images` hardcodeados de `app/layout.tsx` y de todas las páginas públicas que tengan (o hereden) `opengraph-image.tsx`.
- Mantener el fallback global únicamente desde `app/opengraph-image.tsx` (1080×1080).
- Añadir `twitter-image.tsx` (o re-exportar desde `opengraph-image.tsx`) y elegir consistentemente `twitter.card`:
  - `summary_large_image` para impacto visual grande (respaldado por la zona segura central 1.91:1), o `summary` si se prefiere miniatura 1:1 en X (decidir en fase 1 y aplicar uniforme).
- Asegurar `NEXT_PUBLIC_SITE_URL` en producción (`https://futpro.ks7k.dev`) para que `metadataBase` resuelva URLs absolutas válidas para todos los scrapers.

### 5.2 Componente unificado de compartir (`PublicShareMenu` / mejora de `SocialShareButtons`)
Reemplazar la fragmentación actual (`PublicShareButton`, `SocialShareButtons`, `MatchShareCard` con Canvas 2D viejo) por una experiencia coherente en todas las vistas públicas:

- **Opciones disponibles según contexto:**
  1. **WhatsApp:** texto enriquecido por entidad (`lib/social/share-formatter.ts`) + URL limpia (el scraper muestra la imagen 1:1 personalizada).
  2. **Compartir nativo (móvil):** `navigator.share({ title, text, url })`; y botón/opción **«Compartir tarjeta»** que descarga el PNG 1:1 oficial desde la ruta `opengraph-image` y, si `navigator.canShare({ files })` está disponible, lo envía directo como imagen a WhatsApp/Instagram Stories.
  3. **Descargar imagen 1:1 (PNG):** descarga el mismo PNG 1:1 generado por el servidor (fuente única de verdad; elimina el Canvas 2D duplicado en `MatchShareCard`).
  4. **Copiar enlace** y **Compartir en X / Facebook**.
- **Cobertura de vistas públicas:**
  - `/liga/[slug]` (header de liga), `/standings` (conectar `formatStandingsShareText`), `/stats` (conectar `formatTopScorerShareText`), `/matches`, `/matches/[matchId]`, `/teams`, `/teams/[teamSlug]`, `/players/[playerId]` (añadir `formatPlayerShareText`), `/quiniela`.

---

## 6. Arquitectura propuesta de archivos

```txt
lib/og/
├── fonts.ts                 # Carga + caché de Bricolage Grotesque y Inter (.ttf locales)
├── fetch-image.ts           # Descarga segura a Data URI con timeout y fallback
├── tokens.ts                # Paleta Cancha y Cal, safe-zone 1080x1080, contraste WCAG
├── primitives.tsx           # Frame 1:1, Header, Footer, Escudo, Badge de estado, Fila tabla
└── render-og.ts             # Wrapper ImageResponse + headers Cache-Control + compresión < 300KB

app/
├── opengraph-image.tsx                                 # Rediseño 1:1
├── explorar/opengraph-image.tsx                        # Nuevo 1:1
└── liga/[slug]/
    ├── opengraph-image.tsx                             # Rediseño 1:1
    ├── standings/opengraph-image.tsx                   # Nuevo 1:1 (Top 5 real)
    ├── stats/opengraph-image.tsx                       # Rediseño 1:1 (Líderes reales)
    ├── matches/opengraph-image.tsx                     # Nuevo 1:1 (Jornada)
    ├── matches/[matchId]/opengraph-image.tsx           # Rediseño 1:1 (con league_id + scores null-safe)
    ├── teams/opengraph-image.tsx                       # Nuevo 1:1
    ├── teams/[teamSlug]/opengraph-image.tsx            # Rediseño 1:1 (con league_id + stats)
    ├── players/[playerId]/opengraph-image.tsx          # Rediseño 1:1 (con league_id + equipo/goles)
    └── quiniela/opengraph-image.tsx                    # Nuevo 1:1
```

---

## 7. Plan de ejecución por fases (cuando se implemente)

1. **Fase 1 — Base técnica `lib/og/` + Fix de metadatos:** crear `lib/og/*` (fuentes, fetch seguro, frame 1080×1080, compresión) y eliminar los `images: ["/og/futpro-manager.jpg"]` hardcodeados en `app/layout.tsx` y páginas públicas.
2. **Fase 2 — Tarjetas prioritarias 1:1:** partido (`matches/[matchId]`), liga (`[slug]`), tabla (`standings`) y estadísticas (`stats`).
3. **Fase 3 — Resto de rutas públicas 1:1:** equipo (`teams/[teamSlug]`), jugador (`players/[playerId]`), calendario (`matches`), equipos (`teams`), quiniela (`quiniela`), `/` y `/explorar`.
4. **Fase 4 — UI de compartir unificada:** conectar compartir + descarga de tarjeta 1:1 real en todas las vistas públicas; retirar el canvas 2D viejo de `MatchShareCard`.
5. **Fase 5 — Validación en scrapers reales:** verificar peso (< 300 KB), recorte en WhatsApp, Meta Sharing Debugger, X Card Validator y Telegram, más pruebas unitarias de formatters y helpers `lib/og/`.

---

## 8. Criterios de aceptación

- [x] Al pegar cualquier URL pública (`/`, `/explorar`, `/liga/[slug]`, `/standings`, `/stats`, `/matches`, `/matches/[matchId]`, `/teams`, `/teams/[teamSlug]`, `/players/[playerId]`, `/quiniela`) los metadatos apuntan a su `opengraph-image` dinámico propio (sin override de `/og/futpro-manager.jpg`). *(Falta validar caché en scrapers externos tras desplegar).*
- [x] Todas las imágenes públicas salen en formato **1:1 (`1080×1080`)**, con el contenido principal dentro de la zona segura central (`y = 240..840`) y peso **≤ 300 KB** (48–92 KB típico, 210 KB peor caso verificado en tests).
- [x] Escudos/fotos faltantes, lentos o rotos nunca producen error 500 (fallback limpio garantizado + bloqueo SSRF de red privada).
- [x] Todas las consultas OG filtran estrictamente por `league_id` y respetan marcadores `null` sin inventar `0 - 0`.
- [x] El usuario puede compartir enlace o descargar la misma imagen 1:1 oficial desde partido, tabla, estadísticas, equipo, jugador, calendario y quiniela.
- [x] `npm run lint`, `npx tsc --noEmit`, `npm test` (613/613) y `npm run build` en verde.
