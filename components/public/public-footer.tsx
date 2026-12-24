import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { BrandLockup } from "@/components/ui/brand-icon";
import { ChalkLine } from "@/components/public/chalk-line";
import { CookieSettingsButton } from "@/components/privacy/cookie-settings-button";
import { buildWhatsAppLink } from "@/lib/site";
import { cn } from "@/lib/utils";

const whatsappHref = buildWhatsAppLink(
  "Hola, quisiera información sobre FutPro Manager"
);

const linkClass =
  "pub-focus inline-flex min-h-11 items-center gap-1.5 rounded text-sm text-pub-soft transition-colors duration-150 hover:text-pub-ink hover:underline sm:min-h-9";

const headingClass = "text-sm font-medium text-pub-ink";

export function PublicFooter({
  className,
}: {
  /** @deprecated Ya no hay tema claro; se ignora. Se conserva para no romper llamadas existentes. */
  theme?: "dark" | "light";
  className?: string;
}) {
  return (
    <footer className={cn("mt-16 bg-pub-deep text-pub-soft", className)}>
      <ChalkLine />
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-4 lg:grid-cols-5">
          {/* Marca */}
          <div className="col-span-2 lg:col-span-2">
            <BrandLockup />
            <p className="mt-3 max-w-sm text-sm leading-6 text-pub-soft">
              Plataforma SaaS para digitalizar ligas de fútbol amateur. Administra
              equipos, plantillas, resultados y estadísticas oficiales en un solo lugar.
            </p>
          </div>

          {/* Navegación y consulta */}
          <div>
            <h3 className={headingClass}>Explorar</h3>
            <ul className="mt-2">
              <li>
                <Link href="/" className={linkClass}>
                  Inicio
                </Link>
              </li>
              <li>
                <Link href="/explorar" className={linkClass}>
                  Buscar ligas
                </Link>
              </li>
              <li>
                <Link href="/explorar" className={linkClass}>
                  Liga demo
                </Link>
              </li>
              <li>
                <Link href="/#planes" className={linkClass}>
                  Planes y precios
                </Link>
              </li>
              <li>
                <Link href="/#faq" className={linkClass}>
                  Preguntas frecuentes
                </Link>
              </li>
            </ul>
          </div>

          {/* Soporte y ayuda */}
          <div>
            <h3 className={headingClass}>Soporte</h3>
            <ul className="mt-2">
              <li>
                <Link href="/contacto" className={linkClass}>
                  Contacto directo
                </Link>
              </li>
              <li>
                {whatsappHref ? (
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={linkClass}
                  >
                    <span>WhatsApp soporte</span>
                    <ArrowUpRight className="h-4 w-4 text-pub-muted" strokeWidth={1.5} aria-hidden />
                  </a>
                ) : (
                  <span className="inline-flex min-h-11 items-center text-sm text-pub-muted sm:min-h-9">
                    WhatsApp soporte (próximamente)
                  </span>
                )}
              </li>
              <li>
                <Link href="/login" className={linkClass}>
                  Acceso administradores
                </Link>
              </li>
              <li>
                <Link href="/login?mode=register" className={linkClass}>
                  Crear cuenta gratis
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h3 className={headingClass}>Legal</h3>
            <ul className="mt-2">
              <li>
                <Link href="/privacidad" className={linkClass}>
                  Aviso de privacidad
                </Link>
              </li>
              <li>
                <Link href="/terminos" className={linkClass}>
                  Términos y condiciones
                </Link>
              </li>
              {/* El botón vive en components/privacy; aquí solo se alinea con los enlaces. */}
              <li className="[&>button]:pub-focus [&>button]:inline-flex [&>button]:min-h-11 [&>button]:items-center [&>button]:rounded [&>button]:text-sm [&>button]:text-pub-soft [&>button]:hover:text-pub-ink sm:[&>button]:min-h-9">
                <CookieSettingsButton />
              </li>
              <li>
                <span className="inline-flex min-h-9 items-center text-xs text-pub-muted">
                  Cumplimiento LFPDPPP
                </span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-pub-line pt-6 text-xs text-pub-muted">
          <p>© {new Date().getFullYear()} FutPro Manager. Todos los derechos reservados.</p>
        </div>
      </div>
    </footer>
  );
}
