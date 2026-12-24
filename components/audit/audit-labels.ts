import { formatAuditAction } from "@/lib/labels/audit-action-labels";

/** Nombres en pantalla de los tipos de entidad. El valor original es el que se filtra. */
const AUDIT_ENTITY_TYPE_LABELS: Record<string, string> = {
  contact_message: "Mensaje de contacto",
  league: "Liga",
  league_gallery: "Galería de liga",
  league_member: "Miembro de liga",
  match: "Partido",
  match_event: "Evento de partido",
  match_official: "Árbitro de partido",
  notification: "Aviso",
  player: "Jugador",
  player_registration: "Inscripción",
  profile: "Perfil",
  profile_avatar: "Foto de perfil",
  season: "Temporada",
  storage_object: "Archivo",
  team: "Equipo",
  team_member: "Miembro de equipo",
  venue: "Sede",
};

export function formatAuditEntityType(entityType: string): string {
  return AUDIT_ENTITY_TYPE_LABELS[entityType] ?? entityType;
}

/**
 * En el filtro, la acción manual y la `_auto` son opciones distintas con la
 * misma etiqueta: la automática se marca para poder distinguirlas.
 */
export function formatAuditActionOption(action: string): string {
  const label = formatAuditAction(action);
  return action.endsWith("_auto") ? `${label} (automático)` : label;
}
