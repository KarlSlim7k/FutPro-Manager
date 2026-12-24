import type { StatusBadgeVariant } from "@/components/ui/status-badge";
import type { SubscriptionMetricRecord } from "@/lib/billing/mrr-metrics";

type SubscriptionStatus = SubscriptionMetricRecord["status"];

export const SUBSCRIPTION_STATUS_LABELS: Record<SubscriptionStatus, string> = {
  trialing: "Prueba",
  active: "Activa",
  past_due: "Vencida",
  paused: "Pausada",
  cancelled: "Cancelada",
};

export const SUBSCRIPTION_STATUS_VARIANTS: Record<SubscriptionStatus, StatusBadgeVariant> = {
  trialing: "info",
  active: "success",
  past_due: "warning",
  paused: "warning",
  cancelled: "warning",
};
