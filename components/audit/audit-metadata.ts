import { getMatchEventTypeLabel } from "@/components/matches/match-event-type-badge";
import { USER_ROLE_LABELS } from "@/components/users/role-labels";
import { formatInstant } from "@/lib/dates/format-panel-date";
import {
  LEAGUE_STATUS_LABELS,
  MATCH_STATUS_LABELS,
  PLAYER_REGISTRATION_STATUS_LABELS,
  PLAYER_STATUS_LABELS,
  SEASON_STATUS_LABELS,
  TEAM_STATUS_LABELS,
} from "@/lib/labels/status-labels";
import type { MatchEventType } from "@/types/database";

// Partidos al final: son casi todos los registros y comparten valores con temporadas.
const STATUS_LABELS: Record<string, string> = {
  ...PLAYER_REGISTRATION_STATUS_LABELS,
  ...TEAM_STATUS_LABELS,
  ...PLAYER_STATUS_LABELS,
  draft: LEAGUE_STATUS_LABELS.draft,
  upcoming: SEASON_STATUS_LABELS.upcoming,
  ...MATCH_STATUS_LABELS,
};

const ROLE_LABELS: Record<string, string> = {
  ...USER_ROLE_LABELS,
  head_referee: "Árbitro central",
  first_assistant: "Primer asistente",
  second_assistant: "Segundo asistente",
  fourth_official: "Cuarto oficial",
};

type Metadata = Record<string, unknown>;
type Format = (value: unknown) => string;

const text: Format = (value) => (typeof value === "boolean" ? (value ? "Sí" : "No") : String(value));
const from =
  (labels: Record<string, string>): Format =>
  (value) =>
    labels[String(value)] ?? String(value);
const eventType: Format = (value) =>
  getMatchEventTypeLabel(value as MatchEventType) ?? String(value);
const date: Format = (value) =>
  Number.isNaN(Date.parse(String(value)))
    ? String(value)
    : formatInstant(String(value), { dateStyle: "medium", timeStyle: "short" });
const size: Format = (value) => {
  const kb = Number(value) / 1024;
  if (!Number.isFinite(kb)) return String(value);
  return kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(kb))} KB`;
};

/** Datos que se entienden sin conocer la base; lo demás va a "Datos técnicos". */
const FIELDS: Record<string, { label: string; format: Format }> = {
  status: { label: "Estado", format: from(STATUS_LABELS) },
  role: { label: "Rol", format: from(ROLE_LABELS) },
  target_role: { label: "Rol", format: from(ROLE_LABELS) },
  removed_role: { label: "Rol retirado", format: from(ROLE_LABELS) },
  event_type: { label: "Evento", format: eventType },
  minute: { label: "Minuto", format: text },
  scheduled_at: { label: "Fecha", format: date },
  jersey_number: { label: "Número", format: text },
  size_bytes: { label: "Tamaño", format: size },
  title: { label: "Título", format: text },
  reason: { label: "Motivo", format: text },
  recipients: { label: "Destinatarios", format: text },
  count: { label: "Cantidad", format: text },
  total_files: { label: "Archivos", format: text },
  uploaded_count: { label: "Subidos", format: text },
  teams_count: { label: "Equipos", format: text },
  matches_count: { label: "Partidos", format: text },
  matchesCount: { label: "Partidos", format: text },
  syncedEvents: { label: "Eventos subidos", format: text },
  scoreSynced: { label: "Resultado subido", format: text },
};

/** Pares "antes → después", con los nombres que usan la app y los disparadores. */
const CHANGES: Array<{ label: string; before: string[]; after: string[]; format: Format }> = [
  {
    label: "Estado",
    before: ["previous_status", "previous_match_status", "previousStatus"],
    after: ["new_status", "new_match_status", "newStatus"],
    format: from(STATUS_LABELS),
  },
  { label: "Rol", before: ["previous_role", "old_role"], after: ["new_role"], format: from(ROLE_LABELS) },
  { label: "Número", before: ["previous_jersey_number"], after: ["new_jersey_number"], format: text },
];

export type AuditFact = { label: string; value: string };

export function describeAuditMetadata(metadata: Metadata): {
  facts: AuditFact[];
  technical: Array<[string, string]>;
} {
  const used = new Set<string>();
  const facts: AuditFact[] = [];
  const has = (key: string) =>
    metadata[key] !== null && metadata[key] !== undefined && typeof metadata[key] !== "object";
  const addChange = (label: string, before: string | null, after: string | null) => {
    if (before === null && after === null) return;
    const value = before === null || after === null || before === after ? (after ?? before) : `${before} → ${after}`;
    facts.push({ label, value: value as string });
  };

  const score = (home: string, away: string) => {
    if (!has(home) || !has(away)) return null;
    used.add(home).add(away);
    return `${metadata[home]}-${metadata[away]}`;
  };
  const before = score("previous_home_score", "previous_away_score");
  addChange("Marcador", before, score("new_home_score", "new_away_score") ?? score("home_score", "away_score"));

  for (const change of CHANGES) {
    const read = (keys: string[]) => {
      const key = keys.find(has);
      if (!key) return null;
      used.add(key);
      return change.format(metadata[key]);
    };
    addChange(change.label, read(change.before), read(change.after));
  }

  for (const [key, field] of Object.entries(FIELDS)) {
    if (!has(key) || used.has(key)) continue;
    used.add(key);
    facts.push({ label: field.label, value: field.format(metadata[key]) });
  }

  const technical = Object.entries(metadata)
    .filter(([key]) => !used.has(key))
    .map(([key, value]): [string, string] => [
      key,
      value === null || value === undefined
        ? "—"
        : typeof value === "object"
          ? JSON.stringify(value)
          : String(value),
    ]);

  return { facts, technical };
}
