/**
 * Nombres en español de las acciones de auditoría, para mostrarlos en pantalla.
 * El valor original (`match.updated`) sigue siendo el que se guarda y se filtra.
 */
const AUDIT_ACTION_LABELS: Record<string, string> = {
  "audit.purged": "Auditoría depurada",
  "contact_messages.purged": "Mensajes depurados",
  "league.created": "Liga creada",
  "league.status_updated": "Estado de liga actualizado",
  "match.created": "Partido creado",
  "match.deleted": "Partido eliminado",
  "match.event_created": "Evento de partido registrado",
  "match.event_deleted": "Evento de partido eliminado",
  "match.fixture_generated": "Calendario generado",
  "match.offline_synced": "Datos sin conexión sincronizados",
  "match.official_assigned": "Árbitro asignado",
  "match.official_removed": "Árbitro retirado",
  "match.officials_updated": "Árbitros actualizados",
  "match.referee_removed": "Árbitros retirados",
  "match.referee_updated": "Árbitro actualizado",
  "match.result_updated": "Resultado actualizado",
  "match.updated": "Partido actualizado",
  "media.batch_uploaded": "Imágenes subidas",
  "media.deleted": "Imagen eliminada",
  "media.league_logo_updated": "Logo de liga actualizado",
  "media.orphans_cleaned": "Archivos sin uso eliminados",
  "media.player_photo_updated": "Foto de jugador actualizada",
  "media.team_logo_updated": "Logo de equipo actualizado",
  "member.role_updated": "Rol de miembro actualizado",
  "notification.broadcast": "Aviso enviado",
  "player.bulk_imported": "Jugadores importados",
  "player.created": "Jugador creado",
  "player.pardoned": "Suspensión de jugador levantada",
  "player.registration_created": "Jugador inscrito",
  "player.registration_deleted": "Inscripción eliminada",
  "player.registration_updated": "Inscripción actualizada",
  "player.suspended_manually": "Jugador suspendido a mano",
  "player.updated": "Jugador actualizado",
  "profile.avatar_updated": "Foto de perfil actualizada",
  "profile.updated": "Perfil actualizado",
  "season.created": "Temporada creada",
  "standings.recalculate_failed": "Error al recalcular la tabla",
  "standings.recalculated": "Tabla recalculada",
  "standings.recalculated_manual": "Tabla recalculada a mano",
  "storage.object_deleted": "Archivo eliminado",
  "team.bulk_imported": "Equipos importados",
  "team.created": "Equipo creado",
  "team.updated": "Equipo actualizado",
  "team_member.created": "Miembro de equipo agregado",
  "team_member.removed": "Miembro de equipo retirado",
  "team_member.role_updated": "Rol en equipo actualizado",
  "user.global_role_updated": "Rol de usuario actualizado",
  "user.reinstated": "Cuenta rehabilitada",
  "user.super_admin_assigned": "Superadministrador asignado",
  "user.suspended": "Cuenta suspendida",
  "venue.created": "Sede creada",
};

/**
 * Los disparadores de la base guardan la misma acción con el sufijo `_auto`.
 * Una acción sin etiqueta se devuelve tal cual: es mejor verla que ocultarla.
 */
export function formatAuditAction(action: string): string {
  return (
    AUDIT_ACTION_LABELS[action] ??
    AUDIT_ACTION_LABELS[action.replace(/_auto$/, "")] ??
    action
  );
}
