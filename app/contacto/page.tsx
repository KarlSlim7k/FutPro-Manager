import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";
import { ContactForm } from "@/components/contact/contact-form";
import { ChalkLine } from "@/components/public/chalk-line";
import { PublicShell } from "@/components/public/public-shell";
import { CONTACT_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contacto y Soporte",
  description:
    "Ponte en contacto con el equipo de FutPro Manager. Asesoría para digitalizar tu liga de fútbol amateur, soporte técnico y demostraciones.",
};

export default function ContactPage() {
  return (
    <PublicShell header="back">
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        {/* Encabezado */}
        <div className="max-w-2xl">
          <h1 className="font-display text-3xl font-semibold text-pub-ink sm:text-4xl">
            Contacto y asesoría para tu liga
          </h1>
          <p className="mt-3 text-base leading-7 text-pub-soft">
            ¿Quieres digitalizar tu torneo, resolver dudas técnicas o agendar una demostración guiada?
            Cuéntanos qué necesitas con el formulario o por correo.
          </p>
        </div>

        <ChalkLine className="my-10" />

        <div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
          {/* Canales de contacto (izquierda: 5 columnas) */}
          <div className="lg:col-span-5">
            {/* WhatsApp */}
            <p className="flex items-center gap-2 text-sm text-pub-soft">
              <MessageCircle className="h-4 w-4 shrink-0" strokeWidth={1.5} aria-hidden />
              WhatsApp: próximamente
            </p>

            {/* Email */}
            <section className="mt-6 border-t border-pub-line pt-6">
              <h2 className="font-display text-lg font-medium text-pub-ink">Correo electrónico</h2>
              <p className="mt-1 text-sm text-pub-muted">Soporte general e institucional</p>
              <p className="mt-3 text-sm leading-6 text-pub-soft">
                Para solicitudes institucionales, aclaraciones de torneos o reportes técnicos de la plataforma.
              </p>
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="pub-focus mt-3 inline-flex min-h-11 items-center break-all rounded text-sm font-medium text-pub-accent underline-offset-2 transition-colors duration-150 hover:text-pub-ink hover:underline sm:min-h-9"
              >
                {CONTACT_EMAIL}
              </a>
            </section>

            {/* Horario de atención */}
            <section className="mt-6 border-t border-pub-line pt-6 text-sm">
              <h2 className="font-display text-lg font-medium text-pub-ink">Horario de soporte</h2>
              <p className="mt-2 text-pub-soft">Lunes a Viernes: 9:00 AM – 7:00 PM</p>
              <p className="mt-1 text-pub-soft">Sábados y Domingos: Guardia activa durante jornadas de partidos.</p>
            </section>
          </div>

          {/* Formulario de contacto (derecha: 7 columnas), sobre papel como el acceso */}
          <div className="[color-scheme:light] rounded-2xl border border-pub-line bg-pub-on-accent p-6 text-stone-900 sm:p-8 lg:col-span-7">
            <h2 className="font-display text-2xl font-medium text-stone-900">
              Cuéntanos sobre tu liga o torneo
            </h2>
            <p className="mt-2 text-sm leading-6 text-stone-600">
              Déjanos tus datos y nos pondremos en contacto contigo para ayudarte a configurar tu torneo en minutos.
            </p>

            <ContactForm />
          </div>
        </div>
      </main>
    </PublicShell>
  );
}
