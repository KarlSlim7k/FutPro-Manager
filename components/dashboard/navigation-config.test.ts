import { describe, expect, it } from "vitest";
import {
  getActiveNavHref,
  getNavigationForRole,
  type UserDashboardRole,
} from "./navigation-config";

const admin = getNavigationForRole("super_admin").all;
const referee = getNavigationForRole("referee").all;

describe("getActiveNavHref", () => {
  it("marca Ligas en el listado y en las rutas internas de una liga", () => {
    expect(getActiveNavHref(admin, "/dashboard/leagues")).toBe("/dashboard/leagues");
    expect(getActiveNavHref(admin, "/dashboard/leagues/x/matches/y")).toBe("/dashboard/leagues");
  });

  it("en Admin ligas gana el href más largo, no Ligas", () => {
    expect(getActiveNavHref(admin, "/dashboard/leagues/admin")).toBe("/dashboard/leagues/admin");
  });

  it("el panel solo se marca en la ruta exacta", () => {
    expect(getActiveNavHref(admin, "/dashboard")).toBe("/dashboard");
    expect(getActiveNavHref(admin, "/dashboard/teams")).toBe("/dashboard/teams");
    expect(getActiveNavHref(admin, "/dashboard/otra")).toBeNull();
  });

  it("no confunde un prefijo de texto con una ruta hija", () => {
    expect(getActiveNavHref(admin, "/dashboard/leaguesx")).toBeNull();
  });

  it("distingue Mis partidos de Todos los partidos por la query", () => {
    expect(getActiveNavHref(referee, "/dashboard/matches", "myMatches=1")).toBe(
      "/dashboard/matches?myMatches=1"
    );
    expect(getActiveNavHref(referee, "/dashboard/matches", "status=scheduled&myMatches=1")).toBe(
      "/dashboard/matches?myMatches=1"
    );
    expect(getActiveNavHref(referee, "/dashboard/matches")).toBe("/dashboard/matches");
    expect(getActiveNavHref(referee, "/dashboard/matches", "myMatches=0")).toBe("/dashboard/matches");
  });

  it("cada rol marca cada una de sus propias opciones y solo esa", () => {
    const roles: UserDashboardRole[] = [
      "super_admin",
      "league_admin",
      "referee",
      "team_staff",
      "viewer",
    ];
    for (const role of roles) {
      const { all } = getNavigationForRole(role);
      for (const item of all) {
        const [pathname, search] = item.href.split("?");
        expect(getActiveNavHref(all, pathname, search)).toBe(item.href);
      }
    }
  });
});
