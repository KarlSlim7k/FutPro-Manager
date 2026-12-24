import { afterEach, describe, expect, it, vi } from "vitest";
import { generateRoundRobinFixture, type FixtureTeam } from "./round-robin";

const originalTz = process.env.TZ;
const zones = ["UTC", "America/Mexico_City", "Asia/Tokyo"];

const teams: FixtureTeam[] = [
  { id: "t1", name: "Águilas" },
  { id: "t2", name: "Tigres" },
  { id: "t3", name: "Pumas" },
  { id: "t4", name: "Chivas" },
];

function times(config: Partial<Parameters<typeof generateRoundRobinFixture>[0]>) {
  return generateRoundRobinFixture({ teams, ...config }).matches.map((m) => m.scheduledTime);
}

describe("round-robin schedule in Mexico time", () => {
  afterEach(() => {
    vi.useRealTimers();
    if (originalTz === undefined) delete process.env.TZ;
    else process.env.TZ = originalTz;
  });

  it("gives the same instants in every process zone", () => {
    const outputs = zones.map((tz) => {
      process.env.TZ = tz;
      return JSON.stringify(times({ startDate: "2026-10-04", timeSlots: ["10:00", "12:00"] }));
    });
    expect(new Set(outputs).size).toBe(1);
  });

  it("reads the chosen hours as Mexico hours (10:00 is 16:00Z) and adds days on the calendar date", () => {
    for (const tz of zones) {
      process.env.TZ = tz;
      const fixture = generateRoundRobinFixture({
        teams,
        startDate: "2026-10-04",
        timeSlots: ["10:00", "12:00"],
      });
      const byRound = (round: number) =>
        fixture.matches.filter((m) => m.round === round).map((m) => m.scheduledTime);
      expect(byRound(1), tz).toEqual(["2026-10-04T16:00:00.000Z", "2026-10-04T18:00:00.000Z"]);
      expect(byRound(2), tz).toEqual(["2026-10-11T16:00:00.000Z", "2026-10-11T18:00:00.000Z"]);
      expect(byRound(3), tz).toEqual(["2026-10-18T16:00:00.000Z", "2026-10-18T18:00:00.000Z"]);
    }
  });

  it("keeps the Mexico day for evening slots that fall on the next UTC day", () => {
    for (const tz of zones) {
      process.env.TZ = tz;
      const [first] = times({ startDate: "2026-12-31", timeSlots: ["19:00"] });
      expect(first, tz).toBe("2027-01-01T01:00:00.000Z");
    }
  });

  it("respects daysBetweenRounds across month and year boundaries", () => {
    const rounds = (tz: string) => {
      process.env.TZ = tz;
      const fixture = generateRoundRobinFixture({
        teams,
        startDate: "2026-12-28",
        timeSlots: ["09:00"],
        daysBetweenRounds: 5,
      });
      return [1, 2, 3].map((r) => fixture.matches.find((m) => m.round === r)?.scheduledTime);
    };
    for (const tz of zones) {
      expect(rounds(tz), tz).toEqual([
        "2026-12-28T15:00:00.000Z",
        "2027-01-02T15:00:00.000Z",
        "2027-01-07T15:00:00.000Z",
      ]);
    }
  });

  it("defaults the first day to today in Mexico, not today in the process zone", () => {
    vi.useFakeTimers();
    // 03:00Z del 1 de enero todavía es 31 de diciembre en México.
    vi.setSystemTime(new Date("2026-01-01T03:00:00Z"));
    for (const tz of zones) {
      process.env.TZ = tz;
      const [first] = times({ timeSlots: ["10:00"] });
      expect(first, tz).toBe("2025-12-31T16:00:00.000Z");
    }
  });

  it("falls back to today in Mexico when the start date is not a real day", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-06-10T15:00:00Z"));
    const [first] = times({ startDate: "2026-02-31", timeSlots: ["10:00"] });
    expect(first).toBe("2026-06-10T16:00:00.000Z");
  });
});
