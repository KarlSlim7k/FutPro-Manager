import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export interface FaqItem {
  q: string;
  a: string;
}

export interface FaqAccordionProps {
  faqs: FaqItem[];
  /** Se conserva por compatibilidad: el acordeón usa siempre los tonos oscuros públicos. */
  theme?: "dark" | "light";
  className?: string;
}

/**
 * Acordeón con <details>: funciona sin JavaScript, el teclado y los lectores
 * de pantalla lo manejan de forma nativa, y `name` hace que solo haya una
 * respuesta abierta a la vez. La primera nace abierta.
 */
export function FaqAccordion({ faqs, className }: FaqAccordionProps) {
  return (
    <div className={cn("divide-y divide-pub-line border-y border-pub-line", className)}>
      {faqs.map((faq, i) => (
        <details key={faq.q} name="faq-home" open={i === 0} className="group">
          <summary className="pub-focus flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 rounded-lg py-4 text-left text-base font-medium text-pub-ink transition-colors duration-150 hover:text-pub-soft [&::-webkit-details-marker]:hidden">
            <span>{faq.q}</span>
            <ChevronDown
              className="h-5 w-5 shrink-0 text-pub-muted group-open:rotate-180"
              strokeWidth={1.5}
              aria-hidden
            />
          </summary>
          <p className="max-w-2xl pb-5 text-base leading-relaxed text-pub-soft">{faq.a}</p>
        </details>
      ))}
    </div>
  );
}
