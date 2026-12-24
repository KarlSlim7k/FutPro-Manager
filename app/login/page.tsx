import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
import { PublicShell } from "@/components/public/public-shell";
import { createClient } from "@/lib/supabase/server";
import { getLogtoContext } from "@logto/next/server-actions";
import { logtoConfig } from "@/app/logto";

const ADVANTAGES = [
  {
    title: "Tablas y goleo en vivo",
    description: "Puntos y estadísticas recalculados al instante de terminar el partido.",
  },
  {
    title: "Cédulas y árbitros",
    description: "Captura goles y tarjetas desde el celular sin papeles mojados ni pérdidas.",
  },
  {
    title: "Equipos y fichajes",
    description: "Control de plantillas, dorsales y habilitación de jugadores.",
  },
  {
    title: "Portal público abierto",
    description: "Jugadores y aficionados consultan roles y resultados sin necesidad de cuenta.",
  },
];

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    mode?: string;
    suspended?: string;
    signed_out?: string;
    logout?: string;
    error?: string;
  }>;
}) {
  const { mode, suspended, signed_out, logout, error } = await searchParams;
  const isSignedOut = Boolean(signed_out || logout);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let logtoAuthenticated = false;
  try {
    if (logtoConfig.appSecret && logtoConfig.cookieSecret) {
      const ctx = await getLogtoContext(logtoConfig);
      logtoAuthenticated = ctx.isAuthenticated;
    }
  } catch {
    logtoAuthenticated = false;
  }

  if ((user || logtoAuthenticated) && !isSignedOut) {
    redirect("/dashboard");
  }

  const initialMode =
    mode === "register"
      ? "register"
      : mode === "forgot_password"
      ? "forgot_password"
      : "login";

  return (
    <PublicShell header="back">
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8 lg:py-16">
        {/* El formulario va primero: en móvil se ve antes que la presentación. */}
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-start lg:gap-16">
          <section
            aria-label="Acceso"
            className="[color-scheme:light] rounded-2xl border border-pub-line bg-pub-on-accent p-6 text-gray-900 sm:p-8 lg:col-span-5"
          >
            <LoginForm
              initialMode={initialMode}
              suspendedNotice={suspended === "1"}
              signedOutNotice={isSignedOut}
              authError={error}
            />
          </section>

          <section className="lg:col-span-7 lg:pt-4">
            <h1 className="font-display text-3xl font-semibold leading-[1.15] text-pub-ink sm:text-4xl lg:text-5xl">
              Captura la cédula en cancha y la tabla se actualiza sola
            </h1>
            <p className="mt-4 max-w-xl text-base leading-7 text-pub-soft">
              Administra torneos, cédulas digitales, tablas automáticas y plantillas en un
              solo lugar, sin hojas de cálculo ni grupos desorganizados.
            </p>

            <ul className="mt-8 border-t border-pub-line">
              {ADVANTAGES.map((item) => (
                <li
                  key={item.title}
                  className="grid gap-1 border-b border-pub-line py-4 sm:grid-cols-[12rem_1fr] sm:gap-6"
                >
                  <h2 className="text-sm font-medium text-pub-ink">{item.title}</h2>
                  <p className="text-sm leading-6 text-pub-soft">{item.description}</p>
                </li>
              ))}
            </ul>

            {/* Muestra del producto con datos de ejemplo (no es un partido real) */}
            <div className="mt-8 rounded-2xl border border-pub-line bg-pub-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm">
                <div className="flex items-center gap-3">
                  <span className="rounded-md border border-pub-line bg-pub-raised px-2 py-0.5 text-xs font-medium text-pub-soft">
                    Ejemplo
                  </span>
                  <span className="font-medium text-pub-ink">Torneo Apertura 2026</span>
                </div>
                <span className="text-pub-muted">Jornada 10</span>
              </div>

              <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3 border-t border-pub-line pt-4">
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    aria-hidden
                    className="hidden h-8 w-8 shrink-0 items-center sm:flex justify-center rounded-full bg-pub-raised text-xs font-medium text-pub-soft"
                  >
                    DA
                  </span>
                  <span className="text-sm font-medium leading-5 text-pub-ink">Deportivo Azteca</span>
                </div>
                <div className="rounded-lg bg-pub-raised px-4 py-1 font-display text-2xl font-semibold tabular-nums text-pub-accent">
                  3 - 2
                </div>
                <div className="flex min-w-0 items-center justify-end gap-3">
                  <span className="text-right text-sm font-medium leading-5 text-pub-ink">Real Sporting</span>
                  <span
                    aria-hidden
                    className="hidden h-8 w-8 shrink-0 items-center sm:flex justify-center rounded-full bg-pub-raised text-xs font-medium text-pub-soft"
                  >
                    RS
                  </span>
                </div>
              </div>

              <p className="mt-4 text-sm text-pub-muted">
                Actualización instantánea en la tabla general de posiciones
              </p>
            </div>
          </section>
        </div>
      </main>
    </PublicShell>
  );
}
