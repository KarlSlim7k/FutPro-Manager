import { describe, expect, it } from "vitest";
import { toPublicPageViewUrl } from "./public-page-view";

const site = "https://ejemplo.mx";

describe("toPublicPageViewUrl", () => {
  it("cuenta las páginas públicas", () => {
    expect(toPublicPageViewUrl(`${site}/`)).toBe(`${site}/`);
    expect(toPublicPageViewUrl(`${site}/explorar/`)).toBe(`${site}/explorar`);
    expect(toPublicPageViewUrl(`${site}/liga/primera-a/matches/abc`)).toBe(
      `${site}/liga/primera-a/matches/abc`
    );
  });

  it("quita la consulta y el fragmento", () => {
    expect(toPublicPageViewUrl(`${site}/explorar?q=Juan#access_token=x`)).toBe(`${site}/explorar`);
  });

  it("oculta el identificador del jugador", () => {
    expect(toPublicPageViewUrl(`${site}/liga/primera-a/players/123-456`)).toBe(
      `${site}/liga/primera-a/players/[playerId]`
    );
  });

  it.each([
    "/dashboard",
    "/dashboard/leagues/primera-a",
    "/login",
    "/update-password",
    "/callback?code=x",
    "/credencial/123",
    "/ligas-privadas",
  ])("no cuenta %s", (path) => {
    expect(toPublicPageViewUrl(site + path)).toBeNull();
  });

  it("descarta una URL no válida", () => {
    expect(toPublicPageViewUrl("no es una url")).toBeNull();
  });
});
