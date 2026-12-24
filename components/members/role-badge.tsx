import { StatusBadge, type StatusBadgeVariant } from "@/components/ui/status-badge";
import type { AppRole } from "@/types/database";

const roleVariantMap: Record<AppRole, StatusBadgeVariant> = {
  super_admin: "danger",
  league_admin: "info",
  team_admin: "warning",
  coach: "success",
  referee: "neutral",
  viewer: "neutral",
};

const roleLabelMap: Record<AppRole, string> = {
  super_admin: "Super administrador",
  league_admin: "Administrador de liga",
  team_admin: "Administrador de equipo",
  coach: "Cuerpo técnico",
  referee: "Árbitro",
  viewer: "Solo consulta",
};

interface RoleBadgeProps {
  role: AppRole;
}

export function RoleBadge({ role }: RoleBadgeProps) {
  return (
    <StatusBadge variant={roleVariantMap[role]}>
      {roleLabelMap[role]}
    </StatusBadge>
  );
}
