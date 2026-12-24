import type { StatusBadgeVariant } from "@/components/ui/status-badge";
import type { AppRole } from "@/types/database";

/** Nombre del rol global en pantalla. El valor (`super_admin`) es el que se guarda y filtra. */
export const USER_ROLE_LABELS: Record<AppRole, string> = {
  super_admin: "Superadministrador",
  league_admin: "Admin de liga",
  team_admin: "Admin de equipo",
  coach: "Entrenador",
  referee: "Árbitro",
  viewer: "Consulta",
};

export const USER_ROLE_BADGE_VARIANTS: Record<AppRole, StatusBadgeVariant> = {
  super_admin: "danger",
  league_admin: "info",
  team_admin: "warning",
  coach: "success",
  referee: "neutral",
  viewer: "neutral",
};
