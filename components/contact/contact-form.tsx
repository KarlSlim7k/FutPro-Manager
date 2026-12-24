"use client";

import { useActionState } from "react";
import Link from "next/link";
import { CircleCheck, Send } from "lucide-react";
import { PublicButton } from "@/components/public/public-button";
import { CONTACT_EMAIL } from "@/lib/site";
import { submitContactAction, type ContactFormState } from "@/app/contacto/actions";

const EMPTY_CONTACT_STATE: ContactFormState = {
  values: { name: "", league: "", email: "", phone: "", message: "" },
  fieldErrors: {},
  formError: null,
  success: false,
};

// Una sola clase base para todos los campos: mismo fondo, borde y radio.
// Los campos de una línea miden 44px; el área de texto crece desde 112px.
const fieldClass =
  "block w-full rounded-lg border border-stone-400 bg-white px-3 text-base text-stone-900 transition-colors duration-150 placeholder:text-stone-500 hover:border-stone-500 focus-visible:border-pub-accent-strong focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-pub-accent-strong disabled:cursor-not-allowed disabled:bg-stone-100 disabled:text-stone-500 sm:text-sm";
const inputClass = `${fieldClass} h-11`;
const textareaClass = `${fieldClass} min-h-28 py-2.5`;
const labelClass = "text-sm font-medium text-stone-700";
const errorClass = "text-sm text-red-700";
const linkClass =
  "rounded font-medium text-pub-accent-strong underline underline-offset-2 transition-colors duration-150 hover:text-pub-accent-strong-hover hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-pub-accent-strong";

export function ContactForm() {
  const [state, formAction, isPending] = useActionState(
    submitContactAction,
    EMPTY_CONTACT_STATE
  );

  if (state.success) {
    return (
      <div
        role="status"
        className="mt-6 rounded-xl border border-stone-300 bg-white p-6"
      >
        <CircleCheck
          className="h-8 w-8 text-pub-accent-strong"
          strokeWidth={1.5}
          aria-hidden
        />
        <h3 className="mt-3 font-display text-xl font-medium text-stone-900">
          Mensaje recibido
        </h3>
        <p className="mt-2 max-w-md text-sm leading-6 text-stone-600">
          Gracias por escribirnos. Te responderemos a tu correo lo antes
          posible. Si prefieres, también puedes escribirnos directamente a{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} className={linkClass}>
            {CONTACT_EMAIL}
          </a>
          .
        </p>
        <Link
          href="/"
          className={`${linkClass} mt-4 inline-flex min-h-11 items-center text-sm`}
        >
          Volver al inicio
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="mt-6 space-y-4">
      {/* Honeypot anti-spam: oculto para humanos */}
      <div className="hidden" aria-hidden>
        <label htmlFor="company">Empresa</label>
        <input id="company" name="company" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="name" className={labelClass}>
            Tu nombre completo
          </label>
          <input
            id="name"
            name="name"
            type="text"
            required
            placeholder="Ej. Roberto Sánchez"
            defaultValue={state.values.name}
            disabled={isPending}
            className={inputClass}
          />
          {state.fieldErrors.name ? (
            <p className={errorClass}>{state.fieldErrors.name}</p>
          ) : null}
        </div>
        <div className="space-y-1.5">
          <label htmlFor="league" className={labelClass}>
            Nombre de tu liga o torneo
          </label>
          <input
            id="league"
            name="league"
            type="text"
            placeholder="Ej. Liga Dominical Premier"
            defaultValue={state.values.league}
            disabled={isPending}
            className={inputClass}
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="email" className={labelClass}>
            Correo electrónico
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            placeholder="tu-correo@ejemplo.com"
            defaultValue={state.values.email}
            disabled={isPending}
            className={inputClass}
          />
          {state.fieldErrors.email ? (
            <p className={errorClass}>{state.fieldErrors.email}</p>
          ) : null}
        </div>
        <div className="space-y-1.5">
          <label htmlFor="phone" className={labelClass}>
            Teléfono o WhatsApp (opcional)
          </label>
          <input
            id="phone"
            name="phone"
            type="tel"
            placeholder="Ej. 282 123 4567"
            defaultValue={state.values.phone}
            disabled={isPending}
            className={inputClass}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="message" className={labelClass}>
          ¿En qué podemos ayudarte?
        </label>
        <textarea
          id="message"
          name="message"
          rows={4}
          required
          placeholder="Cuéntanos cuántos equipos tienes, qué formato juegas o qué dudas tienes sobre la plataforma..."
          defaultValue={state.values.message}
          disabled={isPending}
          className={textareaClass}
        />
        {state.fieldErrors.message ? (
          <p className={errorClass}>{state.fieldErrors.message}</p>
        ) : null}
      </div>

      {state.formError ? (
        <p
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800"
        >
          {state.formError}
        </p>
      ) : null}

      <PublicButton type="submit" size="lg" disabled={isPending} className="w-full">
        <Send className="h-4 w-4" strokeWidth={1.5} aria-hidden />
        {isPending ? "Enviando..." : "Enviar mensaje"}
      </PublicButton>
      <p className="text-center text-sm text-stone-600">
        ¿Prefieres correo? Escríbenos a{" "}
        <a href={`mailto:${CONTACT_EMAIL}`} className={linkClass}>
          {CONTACT_EMAIL}
        </a>
      </p>
    </form>
  );
}
