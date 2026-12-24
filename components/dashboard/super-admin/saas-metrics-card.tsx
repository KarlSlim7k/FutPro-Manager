import type { SaaSBusinessMetrics } from "@/lib/billing/mrr-metrics";
import { formatCount } from "@/lib/labels/plural";

interface SaasMetricsCardProps {
  metrics: SaaSBusinessMetrics;
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function SaasMetricsCard({ metrics }: SaasMetricsCardProps) {
  const figures = [
    {
      label: "Ingreso mensual",
      value: formatCurrency(metrics.mrr),
      context: `Ingreso anual estimado: ${formatCurrency(metrics.arr)}`,
    },
    {
      label: "Ligas de pago",
      value: metrics.activePaidLeagues.toLocaleString("es-MX"),
      context: `${metrics.trialingLeagues.toLocaleString("es-MX")} en periodo de prueba`,
    },
    {
      label: "Ingreso promedio por liga",
      value: formatCurrency(metrics.arpu),
      context: "Entre las ligas de pago activas",
    },
    {
      // Canceladas sobre todo el historial: no es una tasa por periodo.
      label: "Canceladas",
      value: `${metrics.churnRate}%`,
      context: `${metrics.cancelledLeagues.toLocaleString("es-MX")} de ${formatCount(metrics.totalSubscriptions, "suscripción", "suscripciones")}`,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {figures.map((figure) => (
          <div key={figure.label} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-medium text-gray-600">{figure.label}</p>
            <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-gray-900">
              {figure.value}
            </p>
            <p className="mt-1 text-xs tabular-nums text-gray-600">{figure.context}</p>
          </div>
        ))}
      </div>

      {/* Desglose por planes */}
      {metrics.planDistribution.length > 0 && (
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className="mb-3 text-xs font-medium text-gray-600">Ingreso mensual por plan</h3>
          <div className="space-y-3">
            {metrics.planDistribution.map((plan) => {
              const pct = metrics.mrr > 0 ? Math.round((plan.revenue / metrics.mrr) * 100) : 0;
              return (
                <div key={plan.slug} className="space-y-1">
                  <div className="flex items-center justify-between gap-3 text-xs sm:text-sm">
                    <span className="min-w-0 font-medium text-gray-900">
                      {plan.name}{" "}
                      <span className="font-normal tabular-nums text-gray-500">
                        ({formatCount(plan.count, "suscripción", "suscripciones")})
                      </span>
                    </span>
                    <span className="shrink-0 font-medium tabular-nums text-gray-900">
                      {formatCurrency(plan.revenue)} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
                    {/* Sin ingresos no hay barra. */}
                    <div
                      className="h-full rounded-full bg-emerald-600"
                      style={{ width: `${pct > 0 ? Math.max(pct, 2) : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
