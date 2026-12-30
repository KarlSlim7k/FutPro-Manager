export type StandingTeamSummary = {
  id: string;
  name: string;
  slug: string | null;
  logo_url?: string | null;
};

export type StandingRowViewModel = {
  id: string;
  team_id: string;
  played: number;
  won: number | null;
  drawn: number | null;
  lost: number | null;
  goals_for: number | null;
  goals_against: number | null;
  goal_difference: number;
  points: number;
  updated_at?: string | null;
  team: StandingTeamSummary | null;
  form?: ("W" | "D" | "L")[];
};
