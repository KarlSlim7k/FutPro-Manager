# FutPro Manager

**FutPro Manager** es una plataforma SaaS para la administración, gestión y control de ligas de fútbol amateur, iniciando en la zona regional de **Perote, Veracruz, México**.

El objetivo es digitalizar la operación de ligas locales: equipos, jugadores, temporadas, partidos, resultados, posiciones, estadísticas y contenido público para aficionados.

---

## Highlights del sistema

- Gestión multi-liga desde una sola aplicación.
- Administración de temporadas, torneos y jornadas.
- Registro y control de equipos.
- Registro de jugadores y plantillas.
- Programación de partidos próximos.
- Captura de resultados y eventos del partido.
- Tabla de posiciones automática.
- Roles para administración del sistema, ligas, equipos, entrenadores, árbitros y consulta pública.
- Optimizado para uso móvil.
- Preparado para iniciar gratis y evolucionar a modelo SaaS por suscripción.

---

## Alcance inicial

- Región objetivo: **Perote, Veracruz, México**.
- Modelo inicial: gratuito durante lanzamiento y pruebas.
- Modelo futuro: suscripción por liga.
- Arquitectura inicial: una sola app regional, sin subdominios por liga en la primera etapa.

Ejemplo de rutas futuras:

```txt
/liga/liga-municipal-perote
/liga/torneo-zona-norte
/equipo/club-ejemplo
/partido/temporada-2026-jornada-1
```

---

## Stack

- **Frontend:** Next.js (App Router), React, TypeScript, Tailwind CSS.
- **Backend:** Server Components y Server Actions.
- **Base de datos, Auth y Storage:** Supabase (PostgreSQL con RLS).
- **Deploy:** Vercel.

---

## Documentación del proyecto

- **[Centro de documentación](./docs/README.md):** guías de usuario, arquitectura, diseño, planificación y QA.
- **[AGENTS.md](./AGENTS.md):** comandos de verificación, mapa del código y convenciones, para personas y agentes de IA.

---

## Inicio Rápido para Desarrollo

### Requisitos previos
- Node.js 22.22.2+, 24.15+ o 26+
- Una instancia de Supabase (PostgreSQL + Auth + Storage)

### Pasos de instalación

1. **Clonar el repositorio:**
   ```bash
   git clone https://github.com/KarlSlim7k/FutPro-Manager.git
   cd FutPro-Manager
   ```

2. **Instalar dependencias:**
   ```bash
   npm ci
   ```

3. **Configurar variables de entorno:**
   ```bash
   cp .env.example .env.local
   ```
   Edita `.env.local` con las credenciales de tu proyecto de Supabase (`NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`).

4. **Iniciar servidor de desarrollo:**
   ```bash
   npm run dev
   ```
   Abre [http://localhost:3000](http://localhost:3000) en tu navegador.

5. **Ejecución de pruebas y validación:**
   ```bash
   npm run verify   # Lint, tipos, pruebas y build (sin credenciales)
   ```

---

## Estado del proyecto

🚧 **Fase pre-MVP / Release Candidate.** Arquitectura base completada, seguridad endurecida y suite de pruebas unitarias al 100% pasando.

---

## Autor

Karol Delgado

