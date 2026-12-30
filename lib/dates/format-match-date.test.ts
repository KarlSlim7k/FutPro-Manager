import { afterEach, describe, expect, it } from "vitest";
import {
  formatCalendarDate,
  formatInstantMedium,
  formatMatchDateTime,
  formatMatchDateTimeFull,
  formatMatchDay,
} from "./format-match-date";

const originalTz = process.env.TZ;
const zones = ["UTC", "America/Mexico_City", "Asia/Tokyo", "Pacific/Auckland"];
// Mediodía de México, tal como lo devuelve la base.
const kickoff = "2026-09-20T18:00:00+00:00";

function inEveryZone(fn: () => string) {
  return zones.map((tz) => {
    process.env.TZ = tz;
    return fn();
  });
}

describe("format-match-date", () => {
  afterEach(() => {
    if (originalTz === undefined) delete process.env.TZ;
    else process.env.TZ = originalTz;
  });

  it("shows the Mexico City kickoff as 12:00 p.m. in every process time zone", () => {
    const outputs = inEveryZone(() => formatMatchDateTime(kickoff));
    expect(new Set(outputs).size).toBe(1);
    expect(outputs[0]).toMatch(/12:00/);
    expect(outputs[0]).toMatch(/p\.\s?m\./);
  });

  it("keeps the full, medium and day formats stable across time zones", () => {
    for (const fn of [formatMatchDateTimeFull, formatInstantMedium, formatMatchDay]) {
      const outputs = inEveryZone(() => String(fn(kickoff)));
      expect(new Set(outputs).size).toBe(1);
    }
    expect(formatMatchDateTimeFull(kickoff)).toMatch(/12:00/);
    expect(formatMatchDay(kickoff)).toMatch(/20/);
  });

  it("uses the Mexico City day for late-evening kickoffs", () => {
    // 01:00Z del 21 es las 7:00 p.m. del 20 en México.
    expect(formatMatchDay("2026-09-21T01:00:00Z")).toMatch(/20/);
  });

  it("returns null for missing or invalid days", () => {
    expect(formatMatchDay(null)).toBeNull();
    expect(formatMatchDay("no-es-fecha")).toBeNull();
    expect(formatMatchDateTime(null)).toBe("Fecha y hora no disponibles");
    expect(formatMatchDateTimeFull(null)).toBe("Fecha y hora no disponibles");
  });

  it("never moves a date without time to another day", () => {
    const outputs = inEveryZone(() => formatCalendarDate("2026-09-01"));
    expect(new Set(outputs).size).toBe(1);
    expect(outputs[0]).toMatch(/^1 sep/);
    expect(formatCalendarDate("2026-12-31T00:00:00+00:00")).toMatch(/^31 dic/);
  });
});
