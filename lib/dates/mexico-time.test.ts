import { afterEach, describe, expect, it } from "vitest";
import {
  addCalendarDays,
  getMexicoDay,
  getMexicoToday,
  isCalendarDay,
  isoToMexicoDateTimeLocal,
  mexicoDateTimeToIso,
  mexicoDayEndIso,
  mexicoDayStartIso,
} from "./mexico-time";
import { formatCalendarDay, formatInstant } from "./format-panel-date";

const originalTz = process.env.TZ;
const zones = ["UTC", "America/Mexico_City", "Asia/Tokyo"];

function inEveryZone<T>(fn: () => T): T[] {
  return zones.map((tz) => {
    process.env.TZ = tz;
    return fn();
  });
}

describe("mexico-time", () => {
  afterEach(() => {
    if (originalTz === undefined) delete process.env.TZ;
    else process.env.TZ = originalTz;
  });

  it("saves 18:00 written in Mexico as 00:00Z of the next day in every zone", () => {
    const outputs = inEveryZone(() => mexicoDateTimeToIso("2026-09-20T18:00"));
    expect(outputs).toEqual(Array(zones.length).fill("2026-09-21T00:00:00.000Z"));
  });

  it("matches the seeded kickoff written with an explicit offset", () => {
    expect(mexicoDateTimeToIso("2026-09-20T12:00")).toBe(
      new Date("2026-09-20T12:00:00-06:00").toISOString()
    );
  });

  it("reads an instant back as the same Mexico wall clock in every zone", () => {
    const outputs = inEveryZone(() => isoToMexicoDateTimeLocal("2026-09-21T00:00:00+00:00"));
    expect(outputs).toEqual(Array(zones.length).fill("2026-09-20T18:00"));
  });

  it("round-trips without moving the time, however many times it is saved", () => {
    for (const tz of zones) {
      process.env.TZ = tz;
      let iso: string | null = "2026-09-20T18:00:00.000Z";
      for (let i = 0; i < 5; i++) {
        const local = isoToMexicoDateTimeLocal(iso as string);
        iso = mexicoDateTimeToIso(local);
        expect(iso).toBe("2026-09-20T18:00:00.000Z");
      }
    }
  });

  it("round-trips across a whole year of quarter hours", () => {
    for (let ms = Date.UTC(2026, 0, 1); ms < Date.UTC(2027, 0, 1); ms += 6 * 60 * 60 * 1000 + 15 * 60 * 1000) {
      const iso = new Date(ms).toISOString();
      expect(mexicoDateTimeToIso(isoToMexicoDateTimeLocal(iso))).toBe(
        new Date(Math.floor(ms / 60000) * 60000).toISOString()
      );
    }
  });

  it("computes the offset with Intl, not a fixed -6 (Mexico observed DST until 2022)", () => {
    expect(mexicoDateTimeToIso("2021-07-01T12:00")).toBe("2021-07-01T17:00:00.000Z");
    expect(mexicoDateTimeToIso("2021-01-15T12:00")).toBe("2021-01-15T18:00:00.000Z");
    expect(isoToMexicoDateTimeLocal("2021-07-01T17:00:00Z")).toBe("2021-07-01T12:00");
  });

  it("rejects non-existent local times and picks the first of an ambiguous one", () => {
    // 2021-04-04 02:30 no existió en México (adelanto de reloj).
    expect(mexicoDateTimeToIso("2021-04-04T02:30")).toBeNull();
    // 2021-10-31 01:30 ocurrió dos veces; se toma la primera (UTC-5).
    expect(mexicoDateTimeToIso("2021-10-31T01:30")).toBe("2021-10-31T06:30:00.000Z");
  });

  it("rejects impossible dates and text without the expected format", () => {
    for (const bad of [
      "2026-02-31T10:00",
      "2026-13-01T10:00",
      "2026-00-10T10:00",
      "2026-09-20T24:00",
      "2026-09-20T10:60",
      "2026-09-20 10:00",
      "2026-09-20T10:00:00",
      "2026-09-20T10:00Z",
      "2026-09-20T10:00-06:00",
      "2026-09-20",
      "20/09/2026 10:00",
      "",
      " 2026-09-20T10:00",
    ]) {
      expect(mexicoDateTimeToIso(bad), bad).toBeNull();
    }
    expect(mexicoDateTimeToIso("2028-02-29T10:00")).not.toBeNull();
    expect(mexicoDateTimeToIso("2027-02-29T10:00")).toBeNull();
  });

  it("returns an empty datetime-local value for an invalid instant", () => {
    expect(isoToMexicoDateTimeLocal("no-es-fecha")).toBe("");
  });

  it("gives the Mexico calendar day of an instant, not the UTC day", () => {
    const outputs = inEveryZone(() => getMexicoDay("2026-09-21T01:00:00Z"));
    expect(outputs).toEqual(Array(zones.length).fill("2026-09-20"));
    expect(getMexicoDay("2026-09-20T06:00:00Z")).toBe("2026-09-20");
    expect(getMexicoDay("2026-09-20T05:59:00Z")).toBe("2026-09-19");
    expect(getMexicoDay("basura")).toBeNull();
  });

  it("computes today in Mexico from a given instant", () => {
    expect(getMexicoToday(new Date("2026-01-01T03:00:00Z"))).toBe("2025-12-31");
    expect(getMexicoToday(new Date("2026-01-01T06:00:00Z"))).toBe("2026-01-01");
    expect(getMexicoToday()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("adds calendar days without drifting across month, year or leap day", () => {
    const outputs = inEveryZone(() => addCalendarDays("2026-12-28", 7));
    expect(outputs).toEqual(Array(zones.length).fill("2027-01-04"));
    expect(addCalendarDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addCalendarDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(addCalendarDays("2026-02-31", 1)).toBeNull();
  });

  it("bounds a Mexico day for date filters instead of cutting it at UTC", () => {
    const outputs = inEveryZone(() => [mexicoDayStartIso("2026-09-20"), mexicoDayEndIso("2026-09-20")]);
    for (const out of outputs) {
      expect(out).toEqual(["2026-09-20T06:00:00.000Z", "2026-09-21T05:59:59.999Z"]);
    }
    expect(mexicoDayStartIso("2026-02-31")).toBeNull();
    expect(mexicoDayEndIso("nope")).toBeNull();
  });

  it("validates calendar days", () => {
    expect(isCalendarDay("2026-02-28")).toBe(true);
    expect(isCalendarDay("2026-02-29")).toBe(false);
    expect(isCalendarDay("26-02-28")).toBe(false);
  });
});

describe("format-panel-date", () => {
  afterEach(() => {
    if (originalTz === undefined) delete process.env.TZ;
    else process.env.TZ = originalTz;
  });

  it("formats instants in Mexico whatever the process zone", () => {
    const outputs = inEveryZone(() =>
      formatInstant("2026-09-21T00:00:00Z", { dateStyle: "medium", timeStyle: "short" })
    );
    expect(new Set(outputs).size).toBe(1);
    expect(outputs[0]).toMatch(/^20 sep 2026/);
    expect(outputs[0]).toMatch(/6:00/);
  });

  it("never moves a calendar day", () => {
    const outputs = inEveryZone(() => formatCalendarDay("2026-09-01", { dateStyle: "long" }));
    expect(new Set(outputs).size).toBe(1);
    expect(outputs[0]).toMatch(/^1 de septiembre de 2026/);
  });
});
