import type { Metadata } from "next";
import { ChalkLine } from "@/components/public/chalk-line";
import { PublicShell } from "@/components/public/public-shell";

export const metadata: Metadata = {
  title: "Términos y Condiciones del Servicio",
  description:
    "Términos y condiciones de uso de la plataforma SaaS FutPro Manager para ligas de fútbol amateur.",
};

export default function TermsPage() {
  return (
    <PublicShell header="back">
      <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        {/* Encabezado */}
        <div className="max-w-[56ch]">
          <h1 className="font-display text-3xl font-semibold text-pub-ink sm:text-4xl">
            Términos y Condiciones de Servicio
          </h1>
          <p className="mt-3 text-sm tabular-nums text-pub-muted">
            Última actualización: Septiembre de 2026
          </p>
        </div>

        <ChalkLine className="my-10" />

        {/* Texto legal: solo cambia la presentación; una columna de ~70 caracteres por línea. */}
        <div className="max-w-[56ch] space-y-10 text-base leading-7 text-pub-soft [&_strong]:font-semibold [&_strong]:text-pub-ink">
          <section className="space-y-3">
            <h2 className="font-display text-xl font-medium text-pub-ink">
              1. Aceptación de los Términos
            </h2>
            <p>
              Al acceder, registrarse o utilizar el sitio web y los servicios de{" "}
              <strong>FutPro Manager</strong>, usted declara que ha leído,
              entendido y acepta quedar legalmente obligado por los presentes
              Términos y Condiciones. Si no está de acuerdo con alguna parte de
              estos términos, deberá abstenerse de utilizar la plataforma.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-xl font-medium text-pub-ink">
              2. Descripción del Servicio
            </h2>
            <p>
              FutPro Manager es una plataforma informática de tipo Software as a
              Service (SaaS) destinada a facilitar la gestión operativa y la
              difusión pública de información para ligas, torneos, clubes y
              equipos de fútbol amateur. Entre sus funcionalidades se incluyen el
              registro de equipos y plantillas, generación de roles de juego,
              captura de cédulas arbitrales en cancha, cálculo automatizado de
              tablas de posiciones y consulta pública en tiempo real.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-xl font-medium text-pub-ink">
              3. Cuentas de Usuario y Seguridad
            </h2>
            <p>
              Para acceder a las herramientas administrativas es necesario crear
              una cuenta. El usuario es el único responsable de mantener la
              confidencialidad de sus credenciales de acceso y de todas las
              actividades que ocurran bajo su cuenta. Se compromete a notificar de
              inmediato cualquier uso no autorizado.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-xl font-medium text-pub-ink">
              4. Uso Aceptable y Contenido
            </h2>
            <p>El usuario se compromete a no:</p>
            <ul className="list-disc space-y-2 pl-5 marker:text-pub-muted">
              <li>
                Registrar datos falsos de jugadores, equipos o resultados
                deportivos con el propósito de alterar indebidamente las
                competencias.
              </li>
              <li>
                Subir material que infrinja derechos de autor, marcas registradas
                o que resulte ofensivo, difamatorio o ilegal.
              </li>
              <li>
                Intentar vulnerar la seguridad, autenticación o infraestructura
                técnica de los servidores del servicio.
              </li>
              <li>
                Utilizar mecanismos automatizados (bots, scrapers) que degraden el
                rendimiento del portal para otros usuarios.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-xl font-medium text-pub-ink">
              5. Disponibilidad del Servicio
            </h2>
            <p>
              Nos esforzamos por mantener una disponibilidad continua del
              servicio. No obstante, el acceso puede suspenderse temporalmente por
              mantenimiento programado, actualizaciones de seguridad o causas de
              fuerza mayor fuera de nuestro control. FutPro Manager no asume
              responsabilidad por pérdidas derivadas de interrupciones técnicas
              imprevistas.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-xl font-medium text-pub-ink">
              6. Propiedad Intelectual
            </h2>
            <p>
              El código fuente, diseño, logotipos, elementos gráficos y marcas
              asociadas a FutPro Manager son propiedad exclusiva de sus
              desarrolladores. Los datos deportivos ingresados por cada liga
              (nombres de equipos, resultados, fotografías aportadas) pertenecen a
              sus respectivos titulares, otorgando a FutPro Manager una licencia
              no exclusiva para su procesamiento y difusión en el portal.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-xl font-medium text-pub-ink">
              7. Ley Aplicable y Jurisdicción
            </h2>
            <p>
              Los presentes términos se rigen por las leyes federales de los
              Estados Unidos Mexicanos. Para la resolución de cualquier
              controversia, las partes se someten a la jurisdicción de los
              tribunales competentes del Estado de Veracruz, renunciando a
              cualquier otro fuero que pudiera corresponderles por razón de sus
              domicilios presentes o futuros.
            </p>
          </section>
        </div>
      </main>
    </PublicShell>
  );
}
