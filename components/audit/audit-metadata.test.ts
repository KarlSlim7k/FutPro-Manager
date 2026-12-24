import { describe, expect, it } from "vitest";
import { describeAuditMetadata } from "./audit-metadata";

describe("describeAuditMetadata", () => {
  it("resume un cambio de partido y aparta los datos internos", () => {
    const { facts, technical } = describeAuditMetadata({
      source: "sql_trigger",
      previous_status: "scheduled",
      new_status: "completed",
      previous_home_score: 0,
      previous_away_score: 0,
      new_home_score: 2,
      new_away_score: 1,
      previous_referee_id: null,
      new_referee_id: "abc",
    });
    expect(facts).toEqual([
      { label: "Marcador", value: "0-0 → 2-1" },
      { label: "Estado", value: "Programado → Finalizado" },
    ]);
    expect(technical).toEqual([
      ["source", "sql_trigger"],
      ["previous_referee_id", "—"],
      ["new_referee_id", "abc"],
    ]);
  });

  it("no repite el valor cuando no cambió", () => {
    const { facts } = describeAuditMetadata({ previous_status: "completed", new_status: "completed" });
    expect(facts).toEqual([{ label: "Estado", value: "Finalizado" }]);
  });

  it("no pierde ningún dato: lo desconocido queda como técnico", () => {
    const { facts, technical } = describeAuditMetadata({ event_type: "otro", size_bytes: 122880, nuevo: { a: 1 } });
    expect(facts).toEqual([
      { label: "Evento", value: "otro" },
      { label: "Tamaño", value: "120 KB" },
    ]);
    expect(technical).toEqual([["nuevo", '{"a":1}']]);
  });
});
