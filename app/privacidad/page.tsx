import type { Metadata } from "next";
import Link from "next/link";
import { ChalkLine } from "@/components/public/chalk-line";
import { PublicShell } from "@/components/public/public-shell";

export const metadata: Metadata = {
  title: "Aviso de Privacidad",
  description:
    "Aviso de Privacidad integral de FutPro Manager conforme a la normativa de protección de datos personales.",
};

export default function PrivacyPage() {
  return (
    <PublicShell header="back">
      <main className="mx-auto w-full max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        {/* Encabezado */}
        <div className="max-w-[56ch]">
          <h1 className="font-display text-3xl font-semibold text-pub-ink sm:text-4xl">
            Aviso de Privacidad Integral
          </h1>
          <p className="mt-3 text-sm tabular-nums text-pub-muted">
            Última actualización: Diciembre de 2026
          </p>
        </div>

        <ChalkLine className="my-10" />

        {/* Texto legal: solo cambia la presentación; una columna de ~70 caracteres por línea. */}
        <div className="max-w-[56ch] space-y-10 text-base leading-7 text-pub-soft [&_strong]:font-semibold [&_strong]:text-pub-ink">
          <section className="space-y-3">
            <h2 className="font-display text-xl font-medium text-pub-ink">
              1. Identidad y Domicilio del Responsable
            </h2>
            <p>
              <strong>FutPro Manager</strong>, con operación y desarrollo en el
              municipio de Perote, Veracruz, México, es responsable del uso,
              tratamiento y protección de los datos personales recabados a través
              del portal web y sus servicios conexos, en estricto apego a la Ley
              Federal de Protección de Datos Personales en Posesión de los
              Particulares (LFPDPPP) y su Reglamento.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-xl font-medium text-pub-ink">
              2. Datos Personales que Recabamos
            </h2>
            <p>
              Para prestar los servicios de gestión deportiva y consulta
              pública, recabamos las siguientes categorías de datos:
            </p>
            <ul className="list-disc space-y-2 pl-5 marker:text-pub-muted">
              <li>
                <strong>Administradores de liga y cuerpo técnico:</strong> nombre
                completo, dirección de correo electrónico, contraseña cifrada,
                número de teléfono (opcional) y rol asignado en la liga.
              </li>
              <li>
                <strong>Jugadores:</strong> nombre, apellidos, fotografía de
                perfil (opcional), número dorsal, posición deportiva y estadísticas
                en partidos oficiales. No recabamos datos biométricos ni
                documentos de identidad sensible sin consentimiento expreso.
              </li>
              <li>
                <strong>Árbitros y oficiales:</strong> nombre, designación de
                partido e incidencias reportadas en cédula arbitral.
              </li>
              <li>
                <strong>Usuarios y visitantes públicos:</strong> dirección IP,
                identificadores de dispositivo y analíticas de navegación anónimas
                con fines de rendimiento y seguridad.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-xl font-medium text-pub-ink">
              3. Finalidades del Tratamiento
            </h2>
            <p>Los datos recabados son utilizados para:</p>
            <ul className="list-disc space-y-2 pl-5 marker:text-pub-muted">
              <li>Creación y gestión de cuentas de usuario en la plataforma.</li>
              <li>
                Administración de ligas, temporadas, calendarios de juego y
                cédulas arbitrales digitales.
              </li>
              <li>
                Publicación de resultados deportivos, tablas de posiciones y
                estadísticas de goleo en el portal público.
              </li>
              <li>
                Comunicación operativa relacionada con el servicio, avisos de
                seguridad y recuperación de accesos.
              </li>
              <li>
                Atención a solicitudes de soporte, dudas y demostraciones del
                sistema.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-xl font-medium text-pub-ink">
              4. Transferencia de Datos
            </h2>
            <p>
              FutPro Manager <strong>no vende, alquila ni comercializa</strong> sus
              datos personales a terceros. Únicamente compartimos información con
              proveedores de infraestructura tecnológica indispensables para la
              operación (alojamiento en la nube y bases de datos seguras con cifrado en reposo y en tránsito), bajo estrictos acuerdos de
              confidencialidad.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-xl font-medium text-pub-ink">
              5. Derechos ARCO y Revocación del Consentimiento
            </h2>
            <p>
              Usted tiene derecho a conocer qué datos personales tenemos de usted,
              para qué los utilizamos y las condiciones del uso que les damos
              (Acceso). Asimismo, es su derecho solicitar la corrección de su
              información personal en caso de que esté desactualizada, sea
              inexacta o incompleta (Rectificación); que la eliminemos de
              nuestros registros o bases de datos cuando considere que la misma
              no está siendo utilizada adecuadamente (Cancelación); así como
              oponerse al uso de sus datos personales para fines específicos
              (Oposición).
            </p>
            <p>
              Para el ejercicio de cualquiera de los derechos ARCO o para revocar
              su consentimiento, envíe una solicitud a través de nuestra página de{" "}
              <Link href="/contacto" className="pub-focus rounded font-medium text-pub-accent underline underline-offset-2 transition-colors duration-150 hover:text-pub-ink hover:no-underline">
                Contacto
              </Link>
              . Su solicitud será atendida en un plazo máximo de 20 días hábiles.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-xl font-medium text-pub-ink">
              6. Uso de Cookies y Tecnologías de Rastreo
            </h2>
            <p>
              Utilizamos únicamente cookies estrictamente necesarias para el inicio
              de sesión y la seguridad de la sesión. No utilizamos cookies
              analíticas ni publicitarias. Puede volver a consultar el aviso de
              cookies en cualquier momento desde el pie de página del portal.
            </p>
            <p>
              Para conocer cuántas visitas reciben las páginas públicas utilizamos
              Vercel Web Analytics, un servicio que no instala cookies. Registra
              la página visitada, el sitio de procedencia, la ubicación aproximada
              y el tipo de dispositivo y navegador. No se aplica al panel de
              administración, al acceso a la cuenta ni a las credenciales de
              jugadores.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="font-display text-xl font-medium text-pub-ink">
              7. Cambios al Aviso de Privacidad
            </h2>
            <p>
              El presente aviso de privacidad puede sufrir modificaciones,
              cambios o actualizaciones derivadas de nuevos requerimientos legales
              o de mejoras en nuestras prácticas de privacidad. Cualquier cambio
              sustancial será publicado en esta misma sección.
            </p>
          </section>
        </div>
      </main>
    </PublicShell>
  );
}
