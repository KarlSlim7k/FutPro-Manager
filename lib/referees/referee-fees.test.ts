import { describe, expect, it } from "vitest";
import { calculateRefereeEarnings } from "./referee-fees";

describe("Referee fee estimate", () => {
  it("estimates fees for head referee and assistant matches", () => {
    const assignments = [
      {
        matchId: "m1",
        roundName: "Jornada 1",
        scheduledAt: "2026-09-01T10:00:00Z",
        status: "completed",
        role: "head_referee" as const, // default 400
        homeTeamName: "Deportivo Perote",
        awayTeamName: "Real Azteca",
      },
      {
        matchId: "m2",
        roundName: "Jornada 2",
        scheduledAt: "2026-09-08T10:00:00Z",
        status: "completed",
        role: "first_assistant" as const, // default 250
        homeTeamName: "Pumas",
        awayTeamName: "Tigres",
      },
      {
        matchId: "m3",
        roundName: "Jornada 3",
        scheduledAt: "2026-09-15T10:00:00Z",
        status: "scheduled", // not played yet
        role: "head_referee" as const,
        homeTeamName: "León",
        awayTeamName: "Atlas",
      },
    ];

    const result = calculateRefereeEarnings({ assignments });

    expect(result.totalMatches).toBe(3);
    expect(result.refereedMatches).toBe(2);
    expect(result.estimatedTotal).toBe(650); // 400 + 250
    expect(result.assignments.map((a) => a.counted)).toEqual([true, true, false]);
    // El partido no jugado conserva su tarifa de referencia pero no suma.
    expect(result.assignments[2].feeAmount).toBe(400);
  });

  it("counts in-progress matches and ignores cancelled ones", () => {
    const base = {
      scheduledAt: "2026-09-01T10:00:00Z",
      role: "head_referee" as const,
      homeTeamName: "A",
      awayTeamName: "B",
    };
    const result = calculateRefereeEarnings({
      assignments: [
        { ...base, matchId: "m1", status: "in_progress" },
        { ...base, matchId: "m2", status: "cancelled" },
      ],
    });

    expect(result.refereedMatches).toBe(1);
    expect(result.estimatedTotal).toBe(400);
  });

  it("respects custom tariff overrides", () => {
    const assignments = [
      {
        matchId: "m1",
        scheduledAt: "2026-09-01T10:00:00Z",
        status: "completed",
        role: "head_referee" as const,
        homeTeamName: "A",
        awayTeamName: "B",
      },
    ];

    const result = calculateRefereeEarnings({
      assignments,
      customTariff: {
        head_referee: 600,
        first_assistant: 300,
        second_assistant: 300,
        fourth_official: 200,
      },
    });

    expect(result.estimatedTotal).toBe(600);
    expect(result.refereedMatches).toBe(1);
  });

  it("uses a custom fee per match when provided", () => {
    const result = calculateRefereeEarnings({
      assignments: [
        {
          matchId: "m1",
          scheduledAt: "2026-09-01T10:00:00Z",
          status: "completed",
          role: "fourth_official" as const,
          homeTeamName: "A",
          awayTeamName: "B",
          customFee: 500,
        },
      ],
    });

    expect(result.estimatedTotal).toBe(500);
  });
});
