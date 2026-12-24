import { describe, expect, it } from "vitest";
import { formatAuditAction } from "./audit-action-labels";
import { AUDIT_ACTION_OPTIONS } from "@/lib/audit/audit-filters";
import { formatCount } from "./plural";
import { formatLeagueLocation } from "@/lib/leagues/format-location";

describe("formatAuditAction", () => {
  it("traduce la acción y su variante automática", () => {
    expect(formatAuditAction("match.updated")).toBe("Partido actualizado");
    expect(formatAuditAction("team_member.created_auto")).toBe("Miembro de equipo agregado");
    expect(formatAuditAction("standings.recalculated_auto")).toBe("Tabla recalculada");
  });

  it("tiene etiqueta para todas las acciones del filtro y las que se escriben fuera de él", () => {
    // Las segundas salen de las acciones de la app y de las funciones SQL.
    const written = [
      "contact_messages.purged",
      "league.status_updated",
      "match.fixture_generated",
      "match.offline_synced",
      "notification.broadcast",
      "player.bulk_imported",
      "player.pardoned",
      "player.suspended_manually",
      "storage.object_deleted",
      "team.bulk_imported",
      "user.global_role_updated",
      "user.reinstated",
      "user.super_admin_assigned",
      "user.suspended",
    ];
    const missing = [...AUDIT_ACTION_OPTIONS, ...written].filter(
      (action) => formatAuditAction(action) === action
    );
    expect(missing).toEqual([]);
  });

  it("deja ver una acción desconocida en vez de ocultarla", () => {
    expect(formatAuditAction("nueva.accion")).toBe("nueva.accion");
  });
});

describe("formatCount", () => {
  it("usa singular solo para 1", () => {
    expect(formatCount(0, "usuario", "usuarios")).toBe("0 usuarios");
    expect(formatCount(1, "usuario", "usuarios")).toBe("1 usuario");
    expect(formatCount(12, "usuario", "usuarios")).toBe("12 usuarios");
  });
});

describe("formatLeagueLocation", () => {
  it("no repite ciudad ni estado cuando la región ya los trae", () => {
    expect(
      formatLeagueLocation({ city: "Perote", state: "Veracruz", region: "Perote, Veracruz", country: "Mexico" })
    ).toBe("Perote, Veracruz, Mexico");
    expect(formatLeagueLocation({ city: "Perote", state: "Veracruz", region: "Perote", country: "México" })).toBe(
      "Perote, Veracruz, México"
    );
  });

  it("devuelve vacío sin datos", () => {
    expect(formatLeagueLocation({ city: null, state: " ", region: undefined, country: null })).toBe("");
  });
});
