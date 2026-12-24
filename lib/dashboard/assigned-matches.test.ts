import { describe, expect, it } from "vitest";
import { selectAssignedMatches } from "./assigned-matches";

const now = new Date("2026-12-23T18:00:00Z");
const at = (...dates: string[]) => dates.map((scheduled_at) => ({ scheduled_at }));
const days = (rows: Array<{ scheduled_at: string }>) =>
  rows.map((row) => row.scheduled_at.slice(5, 10));

describe("selectAssignedMatches", () => {
  it("pone primero los que vienen y completa con los pasados más recientes", () => {
    const rows = at(
      "2026-01-10T12:00:00Z",
      "2027-02-01T12:00:00Z",
      "2026-09-13T12:00:00Z",
      "2026-12-30T12:00:00Z",
      "2026-05-02T12:00:00Z",
      "2026-11-20T12:00:00Z",
      "2026-03-15T12:00:00Z"
    );
    expect(days(selectAssignedMatches(rows, now))).toEqual([
      "12-30",
      "02-01",
      "11-20",
      "09-13",
      "05-02",
      "03-15",
    ]);
  });

  it("un historial largo no tapa el siguiente partido", () => {
    const history = at(...Array.from({ length: 10 }, (_, i) => `2026-0${(i % 9) + 1}-01T12:00:00Z`));
    const selected = selectAssignedMatches([...history, ...at("2027-01-05T12:00:00Z")], now);
    expect(selected).toHaveLength(6);
    expect(selected[0].scheduled_at).toBe("2027-01-05T12:00:00Z");
  });

  it("el partido en curso sigue al frente; con 6 por venir no entran pasados", () => {
    const rows = at(
      ...["24", "25", "26", "27", "28", "29"].map((day) => `2026-12-${day}T12:00:00Z`),
      "2026-12-23T17:00:00Z",
      "2026-12-01T12:00:00Z"
    );
    expect(days(selectAssignedMatches(rows, now))).toEqual([
      "12-23",
      "12-24",
      "12-25",
      "12-26",
      "12-27",
      "12-28",
    ]);
  });
});
