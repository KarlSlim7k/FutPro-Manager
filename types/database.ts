export type AppRole =
  | "super_admin"
  | "league_admin"
  | "team_admin"
  | "coach"
  | "referee"
  | "viewer";

export type LeagueStatus = "draft" | "active" | "archived" | "inactive";
export const SEASON_STATUS_VALUES = [
  "draft",
  "upcoming",
  "active",
  "completed",
  "archived",
] as const;
export type SeasonStatus = (typeof SEASON_STATUS_VALUES)[number];
export const TEAM_STATUS_VALUES = ["active", "inactive", "archived"] as const;
export type TeamStatus = (typeof TEAM_STATUS_VALUES)[number];
export const PLAYER_STATUS_VALUES = [
  "active",
  "inactive",
  "injured",
  "suspended",
  "retired",
] as const;
export type PlayerStatus = (typeof PLAYER_STATUS_VALUES)[number];
export const DOMINANT_FOOT_VALUES = ["left", "right", "both"] as const;
export type DominantFoot = (typeof DOMINANT_FOOT_VALUES)[number];
export const PLAYER_REGISTRATION_STATUS_VALUES = [
  "active",
  "inactive",
  "released",
  "transferred",
] as const;
export type PlayerRegistrationStatus = (typeof PLAYER_REGISTRATION_STATUS_VALUES)[number];
export const MATCH_STATUS_VALUES = [
  "scheduled",
  "in_progress",
  "completed",
  "postponed",
  "cancelled",
] as const;
export type MatchStatus = (typeof MATCH_STATUS_VALUES)[number];

export const MATCH_STAGE_VALUES = [
  "regular_season",
  "round_of_16",
  "quarter_finals",
  "semi_finals",
  "third_place",
  "final",
] as const;
export type MatchStage = (typeof MATCH_STAGE_VALUES)[number];

export const MATCH_LEG_VALUES = [
  "single",
  "first_leg",
  "second_leg",
] as const;
export type MatchLeg = (typeof MATCH_LEG_VALUES)[number];

export const MATCH_EVENT_TYPE_VALUES = [
  "goal",
  "own_goal",
  "assist",
  "yellow_card",
  "red_card",
  "substitution",
  "penalty_goal",
  "penalty_miss",
] as const;
export type MatchEventType = (typeof MATCH_EVENT_TYPE_VALUES)[number];

export const MATCH_OFFICIAL_ROLE_VALUES = [
  "head_referee",
  "first_assistant",
  "second_assistant",
  "fourth_official",
] as const;
export type MatchOfficialRole = (typeof MATCH_OFFICIAL_ROLE_VALUES)[number];

export const MATCH_OFFICIAL_ROLE_LABELS: Record<MatchOfficialRole, string> = {
  head_referee: "Árbitro central",
  first_assistant: "Primer asistente",
  second_assistant: "Segundo asistente",
  fourth_official: "Cuarto oficial",
};

export interface MatchOfficial {
  id: string;
  match_id: string;
  profile_id: string;
  role: MatchOfficialRole;
  created_at: string;
  updated_at: string;
}

export type SubscriptionStatus = "trialing" | "active" | "past_due" | "cancelled" | "paused";

export interface Profile {
  id: string;
  full_name: string | null;
  display_name: string | null;
  avatar_url: string | null;
  phone: string | null;
  global_role: AppRole;
  created_at: string;
  updated_at: string;
}

export interface League {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  region: string | null;
  city: string | null;
  state: string | null;
  country: string;
  logo_url: string | null;
  is_public: boolean;
  status: LeagueStatus;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface Season {
  id: string;
  league_id: string;
  name: string;
  slug: string;
  start_date: string;
  end_date: string;
  status: SeasonStatus;
  created_at: string;
  updated_at: string;
}

export interface Team {
  id: string;
  league_id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  primary_color: string | null;
  secondary_color: string | null;
  founded_year: number | null;
  status: TeamStatus;
  created_at: string;
  updated_at: string;
}

export interface Venue {
  id: string;
  league_id: string;
  name: string;
  address: string | null;
  city: string | null;
  state: string | null;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
  updated_at: string;
}

export interface Player {
  id: string;
  league_id: string;
  full_name: string;
  birth_date: string | null;
  photo_url: string | null;
  preferred_position: string | null;
  dominant_foot: DominantFoot | null;
  status: PlayerStatus;
  created_at: string;
  updated_at: string;
}

export interface PlayerTeamRegistration {
  id: string;
  player_id: string;
  team_id: string;
  season_id: string;
  jersey_number: number | null;
  status: PlayerRegistrationStatus;
  registered_at: string;
  created_at: string;
  updated_at: string;
}

export interface Match {
  id: string;
  league_id: string;
  season_id: string;
  home_team_id: string;
  away_team_id: string;
  venue_id: string | null;
  referee_id: string | null;
  scheduled_at: string | null;
  status: MatchStatus;
  home_score: number | null;
  away_score: number | null;
  round_name: string | null;
  stage?: MatchStage | null;
  leg?: MatchLeg | null;
  series_id?: string | null;
  home_penalty_score?: number | null;
  away_penalty_score?: number | null;
  created_at: string;
  updated_at: string;
}

export interface MatchEvent {
  id: string;
  match_id: string;
  team_id: string | null;
  player_id: string | null;
  event_type: MatchEventType;
  minute: number;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Standing {
  id: string;
  league_id: string;
  season_id: string;
  team_id: string;
  played: number;
  won: number | null;
  drawn: number | null;
  lost: number | null;
  goals_for: number | null;
  goals_against: number | null;
  goal_difference: number;
  points: number;
  created_at: string;
  updated_at: string;
}

export type StandingWithTeam = Standing & {
  team: Pick<Team, "id" | "name" | "slug">;
};

export interface AuditLog {
  id: string;
  actor_id: string | null;
  league_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown>;
  created_at: string;
  /** Schema artifact — audit records are immutable; this field is not updated in practice. */
  updated_at: string;
}


export interface MediaUpload {
  id: string;
  league_id: string | null;
  uploaded_by: string;
  bucket: string;
  path: string;
  entity_type: string;
  entity_id: string | null;
  mime_type: string | null;
  size_bytes: number;
  created_at: string;
  updated_at: string;
}

export type RefereeAvailabilityStatus = "available" | "unavailable" | "tentative";

export const REFEREE_AVAILABILITY_STATUS_LABELS: Record<RefereeAvailabilityStatus, string> = {
  available: "Disponible",
  unavailable: "No disponible",
  tentative: "Tentativo",
};

export interface RefereeAvailability {
  id: string;
  profile_id: string;
  league_id: string;
  date: string;
  start_time: string | null;
  end_time: string | null;
  status: RefereeAvailabilityStatus;
  notes: string | null;
  created_at: string;
}

export type UserNotificationType = "match_assignment" | "match_update" | "system";

export interface UserNotification {
  id: string;
  user_id: string;
  league_id: string | null;
  type: UserNotificationType;
  title: string;
  message: string;
  link_url: string | null;
  read_at: string | null;
  created_at: string;
}

export type TutorialMediaType = "gif" | "video" | "image";

export interface TutorialFaqItem {
  q: string;
  a: string;
}

export interface Tutorial {
  id: string;
  slug: string;
  title: string;
  summary: string;
  target_roles: AppRole[];
  tags: string[];
  estimated_minutes: number;
  sort_order: number;
  is_published: boolean;
  related_route: string | null;
  faq: TutorialFaqItem[];
  created_at: string;
  updated_at: string;
}

export interface TutorialStep {
  id: string;
  tutorial_id: string;
  step_order: number;
  title: string;
  body_md: string;
  media_path: string | null;
  media_type: TutorialMediaType | null;
  faq: TutorialFaqItem[];
  created_at: string;
  updated_at: string;
}

export interface TutorialWithSteps extends Tutorial {
  steps: TutorialStep[];
}

