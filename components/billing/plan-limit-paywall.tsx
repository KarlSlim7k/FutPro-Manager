import Link from "next/link";
import { Lock } from "lucide-react";
import { Card } from "@/components/ui/card";
import { getPlanLimits, type PlanLimitCheck } from "@/lib/billing/plan-limits";

interface PlanLimitPaywallProps {
  /** Lo que se intentaba agregar: "otro torneo", "más equipos"… */
  item: string;
  check: PlanLimitCheck;
}

/**
 * Sustituye al formulario cuando la liga llegó al tope de su plan.
 * Todavía no hay cobro en línea: el cambio de plan se pide por contacto y lo asigna un super_admin.
 */
export function PlanLimitPaywall({ item, check }: PlanLimitPaywallProps) {
  const pro = getPlanLimits("pro");
  const alreadyOnPro = check.planName === pro.name;

  return (
    <Card className="sm:p-6">
      <section aria-labelledby="plan-limit-title" className="max-w-2xl">
        <Lock className="h-5 w-5 text-emerald-700" strokeWidth={1.75} aria-hidden />
        <h2 id="plan-limit-title" className="mt-3 text-lg font-semibold text-gray-900">
          Para {item} necesitas {alreadyOnPro ? "un plan más grande" : "el Plan Pro"}
        </h2>
        {check.message ? <p className="mt-1 text-sm leading-6 text-gray-600">{check.message}</p> : null}

        {alreadyOnPro ? null : (
          <>
            <p className="mt-4 text-sm font-medium text-gray-900">El Plan Pro incluye, por liga:</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-700">
              <li>Hasta {pro.maxActiveSeasons} torneos a la vez</li>
              <li>Hasta {pro.maxTeams} equipos</li>
            </ul>
          </>
        )}

        <Link
          href="/contacto"
          className="mt-5 inline-flex h-11 items-center justify-center rounded-lg bg-emerald-700 px-4 text-sm font-medium text-white transition hover:bg-emerald-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-2"
        >
          {alreadyOnPro ? "Solicitar cambio de plan" : "Solicitar el Plan Pro"}
        </Link>
        <p className="mt-3 text-sm text-gray-600">
          Todavía no se paga en línea: escríbenos y te damos el precio y la activación.
        </p>
      </section>
    </Card>
  );
}
