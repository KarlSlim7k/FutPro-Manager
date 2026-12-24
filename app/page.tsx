import type { Metadata } from "next";
import { ArrowUpRight, Check } from "lucide-react";
import { ChalkLine } from "@/components/public/chalk-line";
import { PublicButton } from "@/components/public/public-button";
import { PublicDataError } from "@/components/public/public-data-error";
import { PublicShell } from "@/components/public/public-shell";
import { FloatingWhatsAppButton } from "@/components/contact/floating-whatsapp-button";
import { Eyebrow } from "@/components/ui/eyebrow";
import { Reveal } from "@/components/home/reveal";
import { AnimatedCounter } from "@/components/home/animated-counter";
import { FaqAccordion } from "@/components/home/faq-accordion";
import { HeroStandings } from "@/components/home/hero-standings";
import { ProductPreview } from "@/components/home/product-preview";
import { PLAN_LIMITS_CATALOG } from "@/lib/billing/plan-limits";
import { getHomeData } from "@/lib/home/get-home-data";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "FutPro Manager — Administra ligas de fútbol amateur",
  description:
    "Plataforma SaaS para digitalizar ligas de fútbol amateur: equipos, jugadores, partidos, resultados y tablas de posiciones. Empieza gratis.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "FutPro Manager — Administra ligas de fútbol amateur",
    description:
      "Plataforma SaaS para digitalizar ligas de fútbol amateur: equipos, jugadores, partidos, resultados y tablas de posiciones. Empieza gratis.",
    type: "website",
    locale: "es_MX",
    siteName: "FutPro Manager",
    images: [{ url: "/og/futpro-manager.jpg", width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: "FutPro Manager — Administra ligas de fútbol amateur",
    description: "Plataforma SaaS para digitalizar ligas de fútbol amateur.",
    images: ["/og/futpro-manager.jpg"],
  },
};

const navLinks = [
  { label: "Explorar ligas", href: "/explorar" },
  { label: "Planes", href: "#planes" },
  { label: "Preguntas", href: "#faq" },
  { label: "Contacto", href: "/contacto" },
];

const benefits = [
  {
    role: "Administradores de liga",
    items: [
      "Menos hojas de cálculo: todo en un solo panel.",
      "Publica resultados y tablas en tiempo real.",
      "Gestiona equipos, jugadores y árbitros desde un lugar.",
    ],
  },
  {
    role: "Equipos y entrenadores",
    items: [
      "Calendario de partidos y resultados actualizados.",
      "Plantilla y dorsales del equipo en un clic.",
      "Consulta tu posición en la tabla al instante.",
    ],
  },
  {
    role: "Jugadores y aficionados",
    items: [
      "Consulta pública: sin registro, sin app.",
      "Partidos próximos, resultados y estadísticas.",
      "Perfil de jugador con historial de equipos y eventos.",
    ],
  },
];

const steps = [
  {
    title: "Crea tu liga",
    desc: "Registra tu torneo, categorías y equipos en minutos.",
  },
  {
    title: "Registra partidos",
    desc: "Calendario, marcadores y cédula arbitral desde el celular.",
  },
  {
    title: "Comparte el link",
    desc: "Tabla, resultados y goleadores públicos al instante.",
  },
];

const faqs = [
  {
    q: "¿Los jugadores o aficionados necesitan registrarse para ver los partidos?",
    a: "No. Toda la consulta pública (calendarios, resultados, tabla de posiciones y ficha de jugadores) es abierta y no requiere contraseña ni descarga de aplicaciones.",
  },
  {
    q: "¿Cómo se actualiza la tabla de posiciones?",
    a: "Automáticamente. En cuanto el árbitro o administrador de la liga registra el marcador de un partido finalizado, el sistema recalcula puntos, goles a favor, goles en contra y diferencia de goles de forma instantánea.",
  },
  {
    q: "¿Puedo administrar más de una categoría o torneo?",
    a: "El Plan Lanzamiento, gratuito, incluye un torneo. Para llevar varios torneos o categorías a la vez, como Libre, Veteranos, Femenil o Juvenil, estará el Plan Pro & Torneos, disponible próximamente.",
  },
  {
    q: "¿Se pueden generar cédulas arbitrales e imprimir?",
    a: "Sí. El sistema cuenta con vistas de cédula arbitral y formatos listos para imprimir o consultar en cancha desde cualquier smartphone.",
  },
  {
    q: "¿Tiene algún costo durante el lanzamiento?",
    a: "No. Durante el periodo de lanzamiento la plataforma es 100% gratuita para todas las ligas de fútbol amateur, sin requerir tarjeta de crédito.",
  },
];

const fallbackStandings = [
  { pos: 1, name: "Águilas FC", played: 8, points: 22, diff: "+14" },
  { pos: 2, name: "Real Perote", played: 8, points: 18, diff: "+9" },
  { pos: 3, name: "Lobos Norte", played: 8, points: 15, diff: "+4" },
  { pos: 4, name: "Halcones SC", played: 8, points: 10, diff: "-2" },
];

const launchPlanFeatures = [
  "1 liga o torneo completo",
  `Hasta ${PLAN_LIMITS_CATALOG.gratis.maxTeams} equipos, sin límite de jugadores`,
  "Tabla de posiciones y resultados en tiempo real",
  "Estadísticas individuales (goleo y tarjetas)",
  "Cuadro de liguilla y fases finales",
  "Cédula arbitral móvil en cancha",
];

const proPlanFeatures = [
  "Múltiples torneos y categorías simultáneas",
  "Dominio web propio (ej. miliga.com)",
  "Cédula arbitral digital con firma en cancha",
  "Espacio para patrocinadores de la liga",
  "Soporte prioritario",
];

export default async function Home() {
  const data = await getHomeData();
  const isSampleStandings = data.standings.length === 0;
  const standings = isSampleStandings ? fallbackStandings : data.standings;
  const demoHref = data.demoSlug ? `/liga/${data.demoSlug}` : "/explorar";
  const hasLiveStats =
    data.stats.leagues > 0 ||
    data.stats.teams > 0 ||
    data.stats.finishedMatches > 0;

  return (
    <PublicShell
      header="brand"
      navLinks={navLinks}
      headerAction={
        <>
          <PublicButton href="/login" variant="ghost" size="sm">
            Iniciar sesión
          </PublicButton>
          <PublicButton href="/login?mode=register" size="sm">
            Crear cuenta
          </PublicButton>
        </>
      }
    >
      <main>
        {/* Hero */}
        <section>
          <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 pb-12 pt-10 sm:px-6 sm:pt-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:items-center lg:gap-14 lg:px-8 lg:pb-16 lg:pt-16">
            <div>
              <h1 className="max-w-xl text-balance font-display text-4xl font-semibold leading-[1.1] tracking-tight text-pub-ink sm:text-5xl">
                La tabla, los partidos y las cédulas de tu liga, al día
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-pub-soft sm:text-lg">
                FutPro Manager centraliza equipos, jugadores, partidos, resultados
                y tablas de posiciones para ligas y torneos de fútbol amateur.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                <PublicButton href="/login?mode=register" size="lg">
                  Crear cuenta gratis
                </PublicButton>
                <PublicButton href={demoHref} variant="secondary" size="lg">
                  Ver liga demo
                  <ArrowUpRight className="h-4 w-4" strokeWidth={1.5} aria-hidden />
                </PublicButton>
              </div>
              <p className="mt-3 text-sm text-pub-muted">Gratis durante el lanzamiento</p>

              <form
                action="/explorar"
                method="GET"
                role="search"
                className="mt-8 flex max-w-md flex-col gap-2 sm:flex-row"
              >
                <input
                  type="search"
                  name="q"
                  placeholder="¿Buscas tu liga o equipo? Ej. Perote..."
                  aria-label="Buscar liga o equipo"
                  className="pub-focus h-11 w-full min-w-0 rounded-lg border border-pub-line-strong bg-pub-raised px-4 text-base text-pub-ink transition-colors duration-150 placeholder:text-pub-muted hover:border-pub-muted"
                />
                <PublicButton type="submit" variant="secondary" className="sm:shrink-0">
                  Buscar
                </PublicButton>
              </form>

              <dl className="mt-10 grid max-w-md grid-cols-3 gap-4 border-t border-pub-line pt-6">
                {[
                  { label: "Ligas activas", value: data.stats.leagues },
                  { label: "Equipos", value: data.stats.teams },
                  { label: "Partidos jugados", value: data.stats.finishedMatches },
                ].map((s) => (
                  <div key={s.label} className="flex flex-col">
                    <dt className="order-2 mt-1 text-sm leading-tight text-pub-muted">{s.label}</dt>
                    <dd className="order-1 font-display text-3xl font-medium tabular-nums text-pub-ink">
                      {hasLiveStats ? (
                        <AnimatedCounter value={s.value} />
                      ) : (
                        <span aria-label="Próximamente">—</span>
                      )}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <HeroStandings
              rows={standings}
              isSample={isSampleStandings}
              lastResult={data.results[0]}
              nextMatch={data.upcoming[0]}
              demoHref={demoHref}
            />
          </div>

          {data.unavailable ? (
            <div className="mx-auto max-w-6xl px-4 pb-8 sm:px-6 lg:px-8">
              <PublicDataError />
            </div>
          ) : null}

          {/* Ligas en la plataforma: lista estática */}
          {data.stats.leagueNames.length > 0 ? (
            <div className="mx-auto w-full max-w-6xl px-4 pb-12 sm:px-6 lg:px-8">
              <div className="flex flex-col gap-3 border-t border-pub-line pt-6 sm:flex-row sm:items-baseline sm:gap-6">
                <p className="shrink-0 text-sm text-pub-muted">Ligas en la plataforma</p>
                <ul className="flex flex-wrap gap-x-8 gap-y-2 text-base text-pub-soft">
                  {data.stats.leagueNames.map((name) => (
                    <li key={name}>{name}</li>
                  ))}
                </ul>
              </div>
            </div>
          ) : null}
        </section>

        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
          <ChalkLine />

          {/* Cómo funciona */}
          <Reveal>
            <section className="pt-16 sm:pt-20">
              <div className="grid gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                <div>
                  <Eyebrow tone="inverse">Cómo funciona</Eyebrow>
                  <h2 className="mt-2 text-balance font-display text-3xl font-semibold text-pub-ink sm:text-4xl">
                    Tu liga publicada en tres pasos
                  </h2>
                  <p className="mt-3 max-w-md text-base text-pub-soft">
                    Configura tu torneo en minutos y permite que jugadores y
                    aficionados consulten todo sin apps.
                  </p>
                </div>

                <ol className="grid gap-8 sm:grid-cols-3 sm:gap-6">
                  {steps.map((s, i) => (
                    <li key={s.title} className="border-t border-pub-line-strong pt-4">
                      <span
                        aria-hidden
                        className="font-display text-5xl font-semibold tabular-nums text-pub-muted"
                      >
                        {i + 1}
                      </span>
                      <h3 className="mt-3 text-lg font-medium text-pub-ink">
                        <span className="sr-only">Paso {i + 1}: </span>
                        {s.title}
                      </h3>
                      <p className="mt-2 text-base leading-relaxed text-pub-soft">{s.desc}</p>
                    </li>
                  ))}
                </ol>
              </div>
            </section>
          </Reveal>

          {/* Vista previa del producto */}
          <Reveal>
            <section className="pt-20 sm:pt-24">
              <ProductPreview data={data} demoHref={demoHref} />
            </section>
          </Reveal>

          <ChalkLine className="mt-20 sm:mt-24" />

          {/* Beneficios */}
          <Reveal>
            <section className="pt-16 sm:pt-20">
              <Eyebrow tone="inverse">¿Para quién es FutPro Manager?</Eyebrow>
              <h2 className="mt-2 max-w-2xl text-balance font-display text-3xl font-semibold text-pub-ink sm:text-4xl">
                Qué gana cada parte de la liga
              </h2>
              <div className="mt-10 grid gap-4 md:grid-cols-3">
                {benefits.map((b) => (
                  <div
                    key={b.role}
                    className="rounded-2xl border border-pub-line bg-pub-card p-6"
                  >
                    <h3 className="font-display text-xl font-medium text-pub-ink">{b.role}</h3>
                    <ul className="mt-5 space-y-3">
                      {b.items.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-3 text-base text-pub-soft"
                        >
                          <Check
                            className="mt-1 h-4 w-4 shrink-0 text-pub-muted"
                            strokeWidth={1.5}
                            aria-hidden
                          />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>
          </Reveal>

          {/* Planes */}
          <Reveal>
            <section id="planes" className="scroll-mt-20 pt-20 sm:pt-24">
              <h2 className="max-w-2xl text-balance font-display text-3xl font-semibold text-pub-ink sm:text-4xl">
                Planes para cualquier tamaño de liga
              </h2>
              <p className="mt-3 max-w-xl text-base text-pub-soft">
                Comienza hoy mismo sin costos ocultos y escala conforme tu torneo crezca.
              </p>

              <div className="mt-10 grid gap-6 md:grid-cols-2">
                {/* Plan Lanzamiento */}
                <div className="flex flex-col rounded-2xl border border-pub-line-strong bg-pub-raised p-6 sm:p-8">
                  <p className="text-sm font-medium text-pub-accent">Activo / Gratuito</p>
                  <h3 className="mt-2 font-display text-2xl font-semibold text-pub-ink">
                    Plan Lanzamiento
                  </h3>
                  <p className="mt-2 text-base text-pub-soft">
                    Todo lo esencial para digitalizar tu liga amateur de inmediato.
                  </p>
                  <div className="mt-5 flex items-baseline gap-2">
                    <span className="font-display text-5xl font-semibold tabular-nums text-pub-ink">
                      $0
                    </span>
                    <span className="text-base text-pub-soft">/ mes (100% gratis)</span>
                  </div>
                  <ul className="mt-6 space-y-3 text-base text-pub-ink">
                    {launchPlanFeatures.map((f) => (
                      <li key={f} className="flex items-start gap-3">
                        <Check
                          className="mt-1 h-4 w-4 shrink-0 text-pub-soft"
                          strokeWidth={1.5}
                          aria-hidden
                        />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-auto pt-8">
                    <PublicButton
                      href="/login?mode=register"
                      size="lg"
                      className="w-full"
                    >
                      Comenzar gratis ahora
                    </PublicButton>
                  </div>
                </div>

                {/* Plan Pro & Torneos */}
                <div className="flex flex-col rounded-2xl border border-pub-line bg-pub-card p-6 sm:p-8">
                  <p className="text-sm text-pub-muted">Próximamente</p>
                  <h3 className="mt-2 font-display text-2xl font-semibold text-pub-ink">
                    Plan Pro & Torneos
                  </h3>
                  <p className="mt-2 text-base text-pub-soft">
                    Para organizaciones grandes, múltiples categorías y marcas deportivas.
                  </p>
                  <div className="mt-5 flex items-baseline">
                    <span className="font-display text-3xl font-semibold text-pub-ink sm:text-4xl">
                      Personalizado
                    </span>
                  </div>
                  <ul className="mt-6 space-y-3 text-base text-pub-soft">
                    {proPlanFeatures.map((f) => (
                      <li key={f} className="flex items-start gap-3">
                        <Check
                          className="mt-1 h-4 w-4 shrink-0 text-pub-muted"
                          strokeWidth={1.5}
                          aria-hidden
                        />
                        <span>{f}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-auto pt-8">
                    <PublicButton
                      href="/contacto"
                      variant="secondary"
                      size="lg"
                      className="w-full"
                    >
                      Solicitar información o demo
                    </PublicButton>
                  </div>
                </div>
              </div>
            </section>
          </Reveal>

          <ChalkLine className="mt-20 sm:mt-24" />

          {/* FAQ */}
          <Reveal>
            <section id="faq" className="scroll-mt-20 pt-16 sm:pt-20">
              <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                <div>
                  <h2 className="font-display text-3xl font-semibold text-pub-ink sm:text-4xl">
                    Preguntas frecuentes
                  </h2>
                  <p className="mt-3 max-w-sm text-base text-pub-soft">
                    Todo lo que necesitas saber antes de empezar a usar FutPro Manager.
                  </p>
                </div>
                <FaqAccordion faqs={faqs} />
              </div>
            </section>
          </Reveal>

          {/* CTA final */}
          <Reveal>
            <section className="mb-20 mt-20 rounded-2xl border border-pub-line bg-pub-card px-6 py-10 sm:mb-24 sm:mt-24 sm:px-10 sm:py-12">
              <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
                <div className="max-w-xl">
                  <h2 className="text-balance font-display text-3xl font-semibold text-pub-ink sm:text-4xl">
                    Empieza a digitalizar tu liga hoy
                  </h2>
                  <p className="mt-3 text-base leading-relaxed text-pub-soft">
                    Sin costo durante el lanzamiento. Sin tarjeta de crédito. Tu tabla
                    pública activa en minutos.
                  </p>
                </div>
                <div className="flex flex-col gap-3 sm:flex-row sm:shrink-0">
                  <PublicButton href="/login?mode=register" size="lg">
                    Crear cuenta gratis
                  </PublicButton>
                  <PublicButton href="/explorar" variant="secondary" size="lg">
                    Explorar ligas
                  </PublicButton>
                </div>
              </div>
            </section>
          </Reveal>
        </div>
      </main>

      <FloatingWhatsAppButton />
    </PublicShell>
  );
}
