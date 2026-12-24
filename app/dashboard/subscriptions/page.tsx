import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { createClient } from "@/lib/supabase/server";
import { CreatePlanForm } from "@/components/subscriptions/create-plan-form";
import { PlanToggleButton } from "@/components/subscriptions/plan-toggle-button";
import { AssignSubscriptionForm } from "@/components/subscriptions/assign-subscription-form";
import { SaasMetricsCard } from "@/components/dashboard/super-admin/saas-metrics-card";
import { LoadErrorNotice } from "@/components/dashboard/load-error-notice";
import { calculateSaaSMetrics, type SubscriptionMetricRecord } from "@/lib/billing/mrr-metrics";
import { SUBSCRIPTION_STATUS_LABELS, SUBSCRIPTION_STATUS_VARIANTS } from "@/components/subscriptions/status-labels";

export default async function SubscriptionsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase.from("profiles").select("global_role").eq("id", user.id).maybeSingle();

  if (profile?.global_role !== "super_admin") {
    return (
      <section className="space-y-6">
        <PageHeader backHref="/dashboard" backLabel="Volver al panel" title="Suscripciones" description="Planes, cobro por liga e ingresos" />
        <Card>
          <CardHeader>
            <CardTitle>Acceso restringido</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600">Solo los superadministradores pueden gestionar suscripciones.</p>
          </CardContent>
        </Card>
      </section>
    );
  }

  const [
    { data: plans, error: plansError },
    { data: leagues, error: leaguesError },
    { data: subscriptions, error: subscriptionsError },
  ] = await Promise.all([
    supabase.from("subscription_plans").select("id, name, slug, price_monthly, currency, is_active").order("price_monthly", { ascending: true }),
    supabase.from("leagues").select("id, name, slug").order("name", { ascending: true }),
    supabase
      .from("league_subscriptions")
      .select("id, league_id, plan_id, status, created_at")
      .order("created_at", { ascending: false }),
  ]);

  // Un error de carga no es "sin datos": se registra y se avisa en pantalla.
  if (plansError) console.error("[subscriptions] planes", { code: plansError.code, message: plansError.message });
  if (leaguesError) console.error("[subscriptions] ligas", { code: leaguesError.code, message: leaguesError.message });
  if (subscriptionsError) {
    console.error("[subscriptions] suscripciones", { code: subscriptionsError.code, message: subscriptionsError.message });
  }
  // Las métricas y la tabla por liga dependen de planes y suscripciones.
  const metricsUnavailable = Boolean(plansError || subscriptionsError);
  const leaguesTableUnavailable = Boolean(leaguesError || plansError || subscriptionsError);

  const planList = plans ?? [];
  const leagueList = leagues ?? [];
  const allSubs = subscriptions ?? [];
  const activeSubs = allSubs.filter((s) => ["trialing", "active", "past_due"].includes(s.status));
  const subByLeague = new Map(activeSubs.map((s) => [s.league_id as string, s]));
  const planById = new Map(planList.map((p) => [p.id as string, p]));

  const metricRecords: SubscriptionMetricRecord[] = allSubs.map((s) => {
    const plan = planById.get(s.plan_id);
    return {
      id: s.id,
      status: s.status as SubscriptionMetricRecord["status"],
      planName: plan?.name ?? "Plan General",
      planSlug: plan?.slug ?? "general",
      priceMonthly: Number(plan?.price_monthly ?? 0),
      createdAt: s.created_at,
    };
  });

  const saasMetrics = metricsUnavailable ? null : calculateSaaSMetrics(metricRecords);

  return (
    <section className="space-y-6">
      <PageHeader
        backHref="/dashboard"
        backLabel="Volver al panel"
        title="Suscripciones"
        description="Planes, cobro por liga e ingresos"
      />

      {saasMetrics ? (
        <SaasMetricsCard metrics={saasMetrics} />
      ) : (
        <LoadErrorNotice
          title="No se pudieron calcular los ingresos"
          description="Falló la carga de planes o suscripciones, así que no se muestran cifras para no dar un ingreso mensual incorrecto. Recarga la página para intentarlo de nuevo."
        />
      )}

      <Card>
        <CardHeader>
          <CardTitle>Planes</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {plansError ? (
            <LoadErrorNotice title="No se pudieron cargar los planes" />
          ) : planList.length === 0 ? (
            <EmptyState title="Sin planes" description="Crea el primer plan comercial." />
          ) : (
            <>
              {/* Mobile Cards (< md) */}
              <div className="space-y-3 md:hidden">
                {planList.map((plan) => (
                  <div key={plan.id as string} className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-base font-medium text-gray-900">{plan.name as string}</span>
                        <p className="mt-0.5 font-mono text-xs text-gray-500">{plan.slug as string}</p>
                      </div>
                      <StatusBadge variant={plan.is_active ? "success" : "neutral"}>
                        {(plan.is_active as boolean) ? "Activo" : "Inactivo"}
                      </StatusBadge>
                    </div>
                    <div className="flex items-center justify-between border-t border-gray-100 pt-3">
                      <span className="text-lg font-semibold tabular-nums text-gray-900">
                        ${Number(plan.price_monthly).toFixed(2)} <span className="text-xs font-normal text-gray-500">{plan.currency as string}/mes</span>
                      </span>
                      <PlanToggleButton planId={plan.id as string} isActive={plan.is_active as boolean} />
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table (md+) */}
              <div className="hidden overflow-x-auto rounded-xl border border-gray-200 md:block">
                <table className="min-w-full divide-y divide-gray-200 bg-white text-sm">
                  <thead className="bg-gray-50 text-left text-xs text-gray-600">
                    <tr>
                      <th className="px-4 py-3 font-medium">Nombre</th>
                      <th className="px-4 py-3 font-medium">Precio mensual</th>
                      <th className="px-4 py-3 font-medium">Estado</th>
                      <th className="px-4 py-3 text-right font-medium">Acción</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-gray-700">
                    {planList.map((plan) => (
                      <tr key={plan.id as string}>
                        <td className="px-4 py-3 font-medium text-gray-900">{plan.name as string}</td>
                        <td className="px-4 py-3 tabular-nums">${Number(plan.price_monthly).toFixed(2)} {plan.currency as string}</td>
                        <td className="px-4 py-3">
                          <StatusBadge variant={plan.is_active ? "success" : "neutral"}>
                            {(plan.is_active as boolean) ? "Activo" : "Inactivo"}
                          </StatusBadge>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <PlanToggleButton planId={plan.id as string} isActive={plan.is_active as boolean} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
          <CreatePlanForm />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Suscripciones por liga</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {leaguesTableUnavailable ? (
            <LoadErrorNotice
              title="No se pudieron cargar las suscripciones por liga"
              description="Falló la carga de ligas, planes o suscripciones. No se puede asignar un plan hasta que carguen completas. Recarga la página para intentarlo de nuevo."
            />
          ) : leagueList.length === 0 ? (
            <EmptyState title="Sin ligas" description="Aún no hay ligas registradas." />
          ) : (
            <>
              {/* Mobile Cards (< md) */}
              <div className="space-y-2.5 md:hidden">
                {leagueList.map((league) => {
                  const sub = subByLeague.get(league.id as string);
                  const plan = sub ? planById.get(sub.plan_id as string) : undefined;
                  return (
                    <div key={league.id as string} className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-3.5 shadow-xs">
                      <div className="min-w-0">
                        <span className="block truncate text-sm font-medium text-gray-900">{league.name as string}</span>
                        <span className="text-xs text-gray-600">
                          {plan ? plan.name as string : "Sin suscripción vigente"}
                        </span>
                      </div>
                      {sub ? (
                        <StatusBadge variant={SUBSCRIPTION_STATUS_VARIANTS[sub.status as keyof typeof SUBSCRIPTION_STATUS_VARIANTS]}>
                          {SUBSCRIPTION_STATUS_LABELS[sub.status as keyof typeof SUBSCRIPTION_STATUS_LABELS]}
                        </StatusBadge>
                      ) : (
                        <StatusBadge variant="neutral">Sin plan</StatusBadge>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Desktop Table (md+) */}
              <div className="hidden overflow-x-auto rounded-xl border border-gray-200 md:block">
                <table className="min-w-full divide-y divide-gray-200 bg-white text-sm">
                  <thead className="bg-gray-50 text-left text-xs text-gray-600">
                    <tr>
                      <th className="px-4 py-3 font-medium">Liga</th>
                      <th className="px-4 py-3 font-medium">Plan asignado</th>
                      <th className="px-4 py-3 font-medium">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-gray-700">
                    {leagueList.map((league) => {
                      const sub = subByLeague.get(league.id as string);
                      const plan = sub ? planById.get(sub.plan_id as string) : undefined;
                      return (
                        <tr key={league.id as string}>
                          <td className="px-4 py-3 font-medium text-gray-900">{league.name as string}</td>
                          <td className="px-4 py-3">{plan ? (plan.name as string) : "Sin suscripción vigente"}</td>
                          <td className="px-4 py-3">
                            {sub ? (
                              <StatusBadge variant={SUBSCRIPTION_STATUS_VARIANTS[sub.status as keyof typeof SUBSCRIPTION_STATUS_VARIANTS]}>
                                {SUBSCRIPTION_STATUS_LABELS[sub.status as keyof typeof SUBSCRIPTION_STATUS_LABELS]}
                              </StatusBadge>
                            ) : (
                              <StatusBadge variant="neutral">Sin plan</StatusBadge>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
          {!leaguesTableUnavailable && planList.length > 0 && leagueList.length > 0 ? (
            <AssignSubscriptionForm
              leagues={leagueList.map((l) => ({ id: l.id as string, name: l.name as string }))}
              plans={planList
                .filter((p) => p.is_active as boolean)
                .map((p) => ({ id: p.id as string, name: p.name as string }))}
            />
          ) : null}
        </CardContent>
      </Card>
    </section>
  );
}
