import { describe, expect, it } from "vitest";
import {
  DOMINANT_FOOT_VALUES,
  MATCH_STAGE_VALUES,
  MATCH_STATUS_VALUES,
  PLAYER_REGISTRATION_STATUS_VALUES,
  PLAYER_STATUS_VALUES,
  SEASON_STATUS_VALUES,
  TEAM_STATUS_VALUES,
} from "@/types/database";
import {
  DOMINANT_FOOT_LABELS,
  MATCH_STAGE_LABELS,
  MATCH_STATUS_LABELS,
  PLAYER_REGISTRATION_STATUS_LABELS,
  PLAYER_STATUS_LABELS,
  SEASON_STATUS_LABELS,
  TEAM_STATUS_LABELS,
  isMatchScoreVisible,
} from "./status-labels";

const CASES = [
  ["SeasonStatus", SEASON_STATUS_VALUES, SEASON_STATUS_LABELS],
  ["TeamStatus", TEAM_STATUS_VALUES, TEAM_STATUS_LABELS],
  ["PlayerStatus", PLAYER_STATUS_VALUES, PLAYER_STATUS_LABELS],
  ["PlayerRegistrationStatus", PLAYER_REGISTRATION_STATUS_VALUES, PLAYER_REGISTRATION_STATUS_LABELS],
  ["MatchStatus", MATCH_STATUS_VALUES, MATCH_STATUS_LABELS],
  ["MatchStage", MATCH_STAGE_VALUES, MATCH_STAGE_LABELS],
  ["DominantFoot", DOMINANT_FOOT_VALUES, DOMINANT_FOOT_LABELS],
] as const;

describe("status-labels", () => {
  it.each(CASES)("%s tiene etiqueta en español para cada valor", (_name, values, labels) => {
    const map = labels as Record<string, string>;
    for (const value of values) {
      expect(map[value], `falta etiqueta para "${value}"`).toBeTruthy();
      expect(map[value]).not.toMatch(/_/);
    }
    expect(Object.keys(map).sort()).toEqual([...values].sort());
  });

  it("muestra marcador solo en partidos en juego o finalizados", () => {
    expect(isMatchScoreVisible("in_progress")).toBe(true);
    expect(isMatchScoreVisible("completed")).toBe(true);
    expect(isMatchScoreVisible("scheduled")).toBe(false);
    expect(isMatchScoreVisible("postponed")).toBe(false);
    expect(isMatchScoreVisible("cancelled")).toBe(false);
  });
});
