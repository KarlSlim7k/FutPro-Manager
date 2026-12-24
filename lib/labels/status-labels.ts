import type {
  DominantFoot,
  LeagueStatus,
  MatchStage,
  MatchStatus,
  PlayerRegistrationStatus,
  PlayerStatus,
  SeasonStatus,
  TeamStatus,
} from "@/types/database";

/**
 * Etiquetas en español (México) para los enums que se muestran al público.
 * Cada mapa es un Record exhaustivo: si se agrega un valor al tipo, TypeScript
 * obliga a agregar su etiqueta aquí.
 */

export const LEAGUE_STATUS_LABELS: Record<LeagueStatus, string> = {
  draft: "Borrador",
  active: "Activa",
  inactive: "Inactiva",
  archived: "Archivada",
};

export const SEASON_STATUS_LABELS: Record<SeasonStatus, string> = {
  draft: "Borrador",
  upcoming: "Próxima",
  active: "Activa",
  completed: "Finalizada",
  archived: "Archivada",
};

export const TEAM_STATUS_LABELS: Record<TeamStatus, string> = {
  active: "Activo",
  inactive: "Inactivo",
  archived: "Archivado",
};

export const PLAYER_STATUS_LABELS: Record<PlayerStatus, string> = {
  active: "Activo",
  inactive: "Inactivo",
  injured: "Lesionado",
  suspended: "Suspendido",
  retired: "Retirado",
};

export const PLAYER_REGISTRATION_STATUS_LABELS: Record<PlayerRegistrationStatus, string> = {
  active: "Activo",
  inactive: "Inactivo",
  released: "Liberado",
  transferred: "Transferido",
};

export const MATCH_STATUS_LABELS: Record<MatchStatus, string> = {
  scheduled: "Programado",
  in_progress: "En juego",
  completed: "Finalizado",
  postponed: "Pospuesto",
  cancelled: "Cancelado",
};

export const MATCH_STAGE_LABELS: Record<MatchStage, string> = {
  regular_season: "Temporada regular",
  round_of_16: "Octavos de final",
  quarter_finals: "Cuartos de final",
  semi_finals: "Semifinales",
  third_place: "Tercer lugar",
  final: "Final",
};

export const DOMINANT_FOOT_LABELS: Record<DominantFoot, string> = {
  left: "Izquierda",
  right: "Derecha",
  both: "Ambas",
};

/**
 * Un marcador solo es real cuando el partido está en juego o terminó.
 * En cualquier otro estado, el 0 - 0 de la base es un valor por defecto.
 */
export function isMatchScoreVisible(status: MatchStatus): boolean {
  return status === "in_progress" || status === "completed";
}
