import { ArrowRight } from "lucide-react";
import { PublicButton } from "@/components/public/public-button";
import { Eyebrow } from "@/components/ui/eyebrow";
import { StatusBadge } from "@/components/ui/status-badge";
import type { HomeData } from "@/lib/home/get-home-data";
import { AnimatedCounter } from "./animated-counter";
import { formatMatchDate } from "./format-match-date";

const sampleIncidents = [
  { min: "12'", tipo: "Gol", jugador: "R. Méndez" },
  { min: "34'", tipo: "Gol", jugador: "L. Torres" },
  { min: "67'", tipo: "Gol", jugador: "C. Ríos" },
];

const sampleUpcoming = [
  { local: "Águilas FC", visit: "Lobos Norte", hora: "10:00" },
  { local: "Real Perote", visit: "Halcones SC", hora: "12:00" },
];

function SampleDataNote() {
  return <span className="text-xs text-pub-muted">Datos de ejemplo</span>;
}

function ScoreTile({ value }: { value: number }) {
  return (
    <span className="flex h-16 min-w-14 items-center justify-center rounded-xl border border-pub-line bg-pub-deep px-3 font-display text-5xl font-semibold tabular-nums text-pub-ink sm:h-20 sm:min-w-16">
      {value}
    </span>
  );
}

interface ProductPreviewProps {
  data: HomeData;
  demoHref: string;
}

/**
 * Vista previa del producto con jerarquía: una pieza ancha (la cédula con el
 * marcador) y una menor (el panel de administración). Los datos son reales
 * cuando existen; si no, se marcan como "Datos de ejemplo".
 */
export function ProductPreview({ data, demoHref }: ProductPreviewProps) {
  const result = data.results[0];
  const isSampleResult = !result;
  const isSampleUpcoming = data.upcoming.length === 0;

  const home = result ? result.home : "Águilas FC";
  const away = result ? result.away : "Real Perote";
  const homeScore = result ? (result.homeScore ?? 0) : 2;
  const awayScore = result ? (result.awayScore ?? 0) : 1;

  const upcoming = isSampleUpcoming
    ? sampleUpcoming
    : data.upcoming.slice(0, 2).map((p) => ({
        local: p.home,
        visit: p.away,
        hora: formatMatchDate(p.scheduledAt) ?? "Por definir",
      }));

  const metrics = [
    { label: "Equipos", value: data.stats.teams },
    { label: "Ligas", value: data.stats.leagues },
    { label: "Finalizados", value: data.stats.finishedMatches },
  ];

  return (
    <div>
      <Eyebrow tone="inverse">Vista previa del producto</Eyebrow>
      <h2 className="mt-2 max-w-2xl text-balance font-display text-3xl font-semibold text-pub-ink sm:text-4xl">
        La cédula del partido y el panel de tu liga
      </h2>
      <p className="mt-3 max-w-2xl text-base text-pub-soft">
        Del panel de administración a la consulta pública, sin hojas de cálculo ni
        grupos caóticos de WhatsApp.
      </p>

      <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        {/* Pieza principal: cédula y detalle del partido */}
        <section
          aria-labelledby="preview-cedula-title"
          className="flex flex-col rounded-2xl border border-pub-line bg-pub-card"
        >
          <div className="flex items-center justify-between gap-3 border-b border-pub-line px-5 py-4 sm:px-6">
            <h3
              id="preview-cedula-title"
              className="font-display text-lg font-medium text-pub-ink"
            >
              Cédula y detalle de partido
            </h3>
            {isSampleResult ? <SampleDataNote /> : null}
          </div>

          <div className="flex flex-1 flex-col justify-center px-5 py-8 sm:px-8 sm:py-10">
            <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 sm:gap-6">
              <p className="text-balance text-right text-base font-medium text-pub-ink sm:text-xl">
                {home}
              </p>
              <div className="flex items-center gap-2" role="img" aria-label={`Marcador ${homeScore} a ${awayScore}`}>
                <ScoreTile value={homeScore} />
                <span className="text-pub-muted" aria-hidden>
                  –
                </span>
                <ScoreTile value={awayScore} />
              </div>
              <p className="text-balance text-left text-base font-medium text-pub-ink sm:text-xl">
                {away}
              </p>
            </div>

            <div className="mt-6 flex flex-col items-center gap-2">
              <StatusBadge tone="inverse" variant="neutral">
                Finalizado
              </StatusBadge>
              {result?.round ? <p className="text-sm text-pub-muted">{result.round}</p> : null}
            </div>
          </div>

          {isSampleResult ? (
            <div className="border-t border-pub-line px-5 py-5 sm:px-8">
              <h4 className="text-sm font-medium text-pub-soft">Incidencias del partido</h4>
              <ol className="mt-3 divide-y divide-pub-line">
                {sampleIncidents.map((ev) => (
                  <li
                    key={`${ev.min}-${ev.jugador}`}
                    className="flex items-center gap-4 py-2 text-base"
                  >
                    <span className="w-10 shrink-0 tabular-nums text-pub-muted">{ev.min}</span>
                    <span className="w-12 shrink-0 text-pub-soft">{ev.tipo}</span>
                    <span className="font-medium text-pub-ink">{ev.jugador}</span>
                  </li>
                ))}
              </ol>
            </div>
          ) : null}
        </section>

        {/* Pieza menor: panel administrativo */}
        <section
          aria-labelledby="preview-panel-title"
          className="flex flex-col rounded-2xl border border-pub-line bg-pub-card"
        >
          <div className="border-b border-pub-line px-5 py-4">
            <h3
              id="preview-panel-title"
              className="font-display text-base font-medium text-pub-ink"
            >
              Panel administrativo
            </h3>
          </div>

          <dl className="grid grid-cols-3 divide-x divide-pub-line border-b border-pub-line">
            {metrics.map((m) => (
              <div key={m.label} className="flex flex-col px-4 py-4">
                <dt className="order-2 mt-1 text-sm text-pub-muted">{m.label}</dt>
                <dd className="order-1 font-display text-2xl font-medium tabular-nums text-pub-ink">
                  {data.unavailable ? "—" : <AnimatedCounter value={m.value} />}
                </dd>
              </div>
            ))}
          </dl>

          <div className="flex-1 px-5 py-4">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-sm font-medium text-pub-soft">Próximos partidos</h4>
              {isSampleUpcoming ? <SampleDataNote /> : null}
            </div>
            <ul className="mt-2 divide-y divide-pub-line">
              {upcoming.map((p) => (
                <li
                  key={`${p.local}-${p.visit}`}
                  className="flex items-center justify-between gap-3 py-3 text-base text-pub-ink"
                >
                  <span className="min-w-0 truncate">
                    <span className="font-medium">{p.local}</span>
                    <span className="px-1.5 text-pub-muted">vs</span>
                    {p.visit}
                  </span>
                  <span className="shrink-0 tabular-nums text-pub-soft">{p.hora}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Acciones del panel: solo ilustran lo que se ve ahí, no se pulsan. */}
          <p className="border-t border-pub-line px-5 py-4 text-sm text-pub-muted">
            En el panel: <span className="text-pub-soft">+ Partido</span> ·{" "}
            <span className="text-pub-soft">Gestionar equipos</span>
          </p>
        </section>
      </div>

      <div className="mt-6">
        <PublicButton href={demoHref} variant="ghost" className="-ml-4">
          Ver liga demo completa
          <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden />
        </PublicButton>
      </div>
    </div>
  );
}
