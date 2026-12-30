/**
 * Las nueve tarjetas de liga de punta a punta: consultas, texto y PNG.
 * El cliente falso aplica los filtros pero no tiene RLS, así que una consulta
 * sin `league_id` o sin filtro de visibilidad se nota aquí.
 */
import { randomBytes } from "node:crypto";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { isValidElement, type ReactNode } from "react";
import sharp from "sharp";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import LeagueImage from "@/app/liga/[slug]/opengraph-image";
import MatchImage from "@/app/liga/[slug]/matches/[matchId]/opengraph-image";
import MatchesImage from "@/app/liga/[slug]/matches/opengraph-image";
import PlayerImage from "@/app/liga/[slug]/players/[playerId]/opengraph-image";
import QuinielaImage from "@/app/liga/[slug]/quiniela/opengraph-image";
import StandingsImage from "@/app/liga/[slug]/standings/opengraph-image";
import StatsImage from "@/app/liga/[slug]/stats/opengraph-image";
import TeamImage from "@/app/liga/[slug]/teams/[teamSlug]/opengraph-image";
import TeamsImage from "@/app/liga/[slug]/teams/opengraph-image";
import { OG_MAX_BYTES, renderOgCard } from "./render-og";

type Row = Record<string, unknown>;

const realFetch = globalThis.fetch;

/** Sustituye solo el CDN falso: `next/og` también usa fetch para su WASM. */
function stubCdn(reply: (url: string) => Response) {
  vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) =>
    String(input).startsWith("https://cdn.example.com/")
      ? reply(String(input))
      : realFetch(input, init)
  );
}

function png(body: Buffer) {
  return new Response(new Uint8Array(body), {
    headers: { "content-type": "image/png" },
  });
}

const db = vi.hoisted(() => ({
  tables: {} as Record<string, Record<string, unknown>[]>,
  failing: new Set<string>(),
}));

vi.mock("@/lib/supabase/public", () => ({
  createPublicClient: () => ({ from: (table: string) => fakeQuery(table) }),
}));

vi.mock("./render-og", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./render-og")>();
  return { ...actual, renderOgCard: vi.fn(actual.renderOgCard) };
});

function fakeQuery(table: string) {
  const filters: ((row: Row) => boolean)[] = [];
  const orders: { column: string; ascending: boolean }[] = [];
  let single = false;
  let head = false;
  let max = Infinity;

  function run() {
    if (db.failing.has(table)) {
      return { data: null, count: null, error: new Error(`falla ${table}`) };
    }
    const rows = (db.tables[table] ?? [])
      .filter((row) => filters.every((filter) => filter(row)))
      .sort((a, b) => {
        for (const { column, ascending } of orders) {
          if (a[column] === b[column]) continue;
          const less = (a[column] as string) < (b[column] as string);
          return less === ascending ? -1 : 1;
        }
        return 0;
      })
      .slice(0, max);
    return {
      data: head ? null : single ? (rows[0] ?? null) : rows,
      count: rows.length,
      error: null,
    };
  }

  const query = {
    select(_columns: string, options?: { head?: boolean }) {
      head = options?.head ?? false;
      return query;
    },
    eq(column: string, value: unknown) {
      filters.push((row) => row[column] === value);
      return query;
    },
    neq(column: string, value: unknown) {
      filters.push((row) => row[column] !== value);
      return query;
    },
    in(column: string, values: unknown[]) {
      filters.push((row) => values.includes(row[column]));
      return query;
    },
    not(column: string, _operator: "is", value: unknown) {
      filters.push((row) => row[column] !== value);
      return query;
    },
    order(column: string, options?: { ascending?: boolean }) {
      orders.push({ column, ascending: options?.ascending ?? true });
      return query;
    },
    limit(count: number) {
      max = count;
      return query;
    },
    maybeSingle() {
      single = true;
      return query;
    },
    then<T>(resolve: (value: ReturnType<typeof run>) => T) {
      return Promise.resolve(run()).then(resolve);
    },
  };
  return query;
}

/** Texto visible del árbol que recibe `renderOgCard`. */
function textOf(node: ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join(" ");
  if (!isValidElement(node)) return "";
  const props = node.props as Record<string, ReactNode>;
  if (typeof node.type === "function") {
    return textOf((node.type as (p: unknown) => ReactNode)(props));
  }
  return textOf(props.children);
}

/** Ejecuta una ruta y comprueba que entrega un PNG apto para WhatsApp. */
async function renderRoute(
  name: string,
  route: (props: { params: Promise<never> }) => Promise<Response>,
  params: Record<string, string>
) {
  const response = await route({ params: Promise.resolve(params) as Promise<never> });
  const png = Buffer.from(await response.arrayBuffer());

  // OG_PREVIEW_DIR=<carpeta> guarda las tarjetas para revisarlas a ojo.
  if (process.env.OG_PREVIEW_DIR) {
    await writeFile(path.join(process.env.OG_PREVIEW_DIR, `${name}.png`), png);
  }
  console.info(`[og] ${name}: ${png.length} bytes`);

  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("image/png");
  expect(png.subarray(0, 4).toString("latin1")).toBe("\x89PNG");
  expect(await sharp(png).metadata()).toMatchObject({ width: 1080, height: 1080 });
  expect(png.length).toBeLessThanOrEqual(OG_MAX_BYTES);

  const [element] = vi.mocked(renderOgCard).mock.lastCall!;
  return {
    text: textOf(element).replace(/\s+/g, " "),
    cache: response.headers.get("cache-control")!,
  };
}

const LEAGUE = "liga-perote";
const FALLBACK = "Consulta tu liga en línea";
const images: Record<string, Buffer> = {};

const day = (value: string) => `2026-${value}T18:00:00Z`;

function seed(): Record<string, Row[]> {
  const league = (id: string, slug: string, name: string, extra: Row = {}) => ({
    id,
    slug,
    name,
    logo_url: null,
    city: "Perote",
    state: "Veracruz",
    region: "Perote, Veracruz",
    country: "Mexico",
    is_public: true,
    status: "active",
    ...extra,
  });
  const team = (
    id: string,
    name: string,
    extra: Row = {},
    league_id = "l1"
  ) => ({
    id,
    league_id,
    name,
    slug: id,
    logo_url: `https://cdn.example.com/${id}.png`,
    primary_color: null,
    status: "active",
    ...extra,
  });
  const standing = (team_id: string, points: number, difference: number) => ({
    league_id: "l1",
    season_id: "s1",
    team_id,
    played: 15,
    points,
    goal_difference: difference,
    goals_for: null,
  });
  const match = (id: string, extra: Row) => ({
    id,
    league_id: "l1",
    season_id: "s1",
    venue_id: "v1",
    round_name: "Jornada 12",
    home_team_id: "aguilas",
    away_team_id: "lobos",
    scheduled_at: day("12-20"),
    status: "completed",
    home_score: null,
    away_score: null,
    ...extra,
  });
  const event = (match_id: string, extra: Row) => ({
    match_id,
    team_id: "aguilas",
    player_id: "p1",
    event_type: "goal",
    minute: 12,
    ...extra,
  });

  return {
    leagues: [
      league("l1", LEAGUE, "Primera Fuerza Especial"),
      league("l2", "otra-liga", "Otra Liga"),
      league("l3", "liga-secreta", "Liga Secreta", { is_public: false }),
      league("l4", "liga-apagada", "Liga Apagada", { status: "inactive" }),
      league(
        "l5",
        "liga-vacia",
        "Liga Municipal de Fútbol Amateur de Veteranos de Perote"
      ),
    ],
    seasons: [
      {
        id: "s0",
        league_id: "l1",
        name: "Borrador 2027",
        status: "draft",
        start_date: "2027-01-01",
      },
      {
        id: "s1",
        league_id: "l1",
        name: "Torneo 2026 · Piso Parejo",
        status: "active",
        start_date: "2026-08-16",
      },
    ],
    teams: [
      team("aguilas", "Águilas de la Sierra", { primary_color: "#e0b252" }),
      team("lobos", "Deportivo Lobos de San Antonio Limón", {
        primary_color: "#000000",
        logo_url: "https://cdn.example.com/roto.png",
      }),
      team("toros", "Toros Neza", { primary_color: "no-es-color" }),
      team("pumas", "Pumas", { logo_url: null }),
      team("halcones", "Halcones"),
      team("coyotes", "Coyotes"),
      team("tigres", "Tigres"),
      team("leones", "Leones"),
      team("viejo", "Equipo Archivado", { status: "archived" }),
      team("ajeno", "Águilas Ajenas", { slug: "aguilas" }, "l2"),
    ],
    standings: [
      standing("toros", 20, 3),
      standing("aguilas", 37, 28),
      standing("lobos", 31, 12),
      standing("pumas", 25, -1),
      standing("halcones", 22, 0),
      standing("coyotes", 9, -14),
    ],
    venues: [{ id: "v1", league_id: "l1", name: "Unidad Deportiva Municipal" }],
    matches: [
      match("m-score", { home_score: 3, away_score: 0 }),
      match("m-null", {}),
      match("m-live", {
        status: "in_progress",
        home_score: 1,
        away_score: 1,
        round_name: "Jornada 13",
        scheduled_at: day("12-29"),
      }),
      match("m-next", {
        status: "scheduled",
        round_name: "Jornada 14",
        home_team_id: "toros",
        away_team_id: "pumas",
        scheduled_at: "2099-01-10T18:00:00Z",
        home_score: 0,
        away_score: 0,
      }),
      match("m-foreign", { league_id: "l2", season_id: "s9" }),
    ],
    match_events: [
      event("m-score", {}),
      event("m-score", { minute: 45, event_type: "penalty_goal" }),
      event("m-score", { minute: 80, player_id: "p2" }),
      event("m-score", { minute: 81, player_id: "p2", event_type: "assist" }),
      event("m-foreign", { minute: 3 }),
    ],
    players: [
      {
        id: "p1",
        league_id: "l1",
        full_name: "José Luis Hernández Martínez",
        photo_url: "https://cdn.example.com/foto.png",
        preferred_position: "Delantero",
      },
      {
        id: "p2",
        league_id: "l1",
        full_name: "Carlos Ruiz",
        photo_url: null,
        preferred_position: null,
      },
      {
        id: "p-ajeno",
        league_id: "l2",
        full_name: "Jugador Ajeno",
        photo_url: null,
        preferred_position: null,
      },
    ],
    player_team_registrations: [
      {
        player_id: "p1",
        team_id: "aguilas",
        season_id: "s1",
        status: "active",
        jersey_number: 9,
        registered_at: day("08-01"),
      },
    ],
  };
}

beforeAll(async () => {
  const crest = (color: string) =>
    sharp(
      Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240"><path d="M20 20h200v110q0 70-100 100Q20 200 20 130z" fill="${color}"/><circle cx="120" cy="110" r="50" fill="#fff"/></svg>`
      )
    )
      .png()
      .toBuffer();
  images.crest = await crest("#0a7a56");
  // Ruido puro: el peor caso para el peso del PNG.
  images.noise = await sharp(randomBytes(320 * 320 * 3), {
    raw: { width: 320, height: 320, channels: 3 },
  })
    .png()
    .toBuffer();
});

beforeEach(() => {
  db.tables = seed();
  db.failing.clear();
  stubCdn((url) => {
    if (url.includes("roto")) return new Response("no", { status: 404 });
    return png(url.includes("foto") ? images.noise : images.crest);
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("tarjetas de liga", { timeout: 60_000 }, () => {
  it("liga: nombre, ubicación sin repetir y cifras de la temporada activa", async () => {
    const { text } = await renderRoute("league", LeagueImage, { slug: LEAGUE });

    expect(text).toContain("Primera Fuerza Especial");
    expect(text).toContain("Perote, Veracruz, Mexico");
    expect(text).toContain("Torneo 2026 · Piso Parejo");
    expect(text).toContain("8 Equipos activos");
    expect(text).toContain("4 Partidos");
  });

  it("partido con marcador: resultado, sede y goleadores", async () => {
    const { text, cache } = await renderRoute("match-score", MatchImage, {
      slug: LEAGUE,
      matchId: "m-score",
    });

    expect(text).toContain("3 - 0");
    expect(text).toContain("Unidad Deportiva Municipal");
    expect(text).toContain("José Luis Hernández Martínez 12', 45' (P)");
    expect(text).toContain("Carlos Ruiz 80'");
    expect(cache).toContain("s-maxage=3600");
  });

  it("partido finalizado sin marcador: nunca 0 - 0", async () => {
    const { text } = await renderRoute("match-null", MatchImage, {
      slug: LEAGUE,
      matchId: "m-null",
    });

    expect(text).toContain("Sin marcador");
    expect(text).not.toMatch(/0 - 0/);
  });

  it("partido programado: VS aunque la base traiga 0 y 0", async () => {
    const { text } = await renderRoute("match-scheduled", MatchImage, {
      slug: LEAGUE,
      matchId: "m-next",
    });

    expect(text).toContain("VS");
    expect(text).not.toContain("0 - 0");
  });

  it("partido en juego: caché corta también en stale", async () => {
    const { text, cache } = await renderRoute("match-live", MatchImage, {
      slug: LEAGUE,
      matchId: "m-live",
    });

    expect(text).toContain("En juego");
    expect(cache).toContain("s-maxage=60, stale-while-revalidate=60");
  });

  it("tabla: top 5 ordenado, sin el sexto", async () => {
    const { text } = await renderRoute("standings", StandingsImage, {
      slug: LEAGUE,
    });

    const order = ["Águilas", "Deportivo Lobos", "Pumas", "Halcones", "Toros"];
    const positions = order.map((name) => text.indexOf(name));
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
    expect(positions.every((index) => index >= 0)).toBe(true);
    expect(text).not.toContain("Coyotes");
    expect(text).toContain("+28");
    expect(text).toContain("6 equipos");
  });

  it("estadísticas: goleadores y asistente reales", async () => {
    const { text } = await renderRoute("stats", StatsImage, { slug: LEAGUE });

    expect(text).toContain("José Luis Hernández");
    expect(text).toContain("2 goles");
    expect(text).toContain("Máximo asistente");
    expect(text).toContain("Carlos Ruiz");
  });

  it("estadísticas sin goleadores: cifras de marcadores y valla invicta", async () => {
    db.tables.match_events = [];
    const { text } = await renderRoute("stats-empty", StatsImage, {
      slug: LEAGUE,
    });

    expect(text).toContain("Aún no hay goleadores registrados");
    expect(text).toContain("3 Goles");
    expect(text).toContain("Valla invicta");
  });

  it("equipo: usa el de esta liga aunque el slug se repita", async () => {
    db.tables.teams.reverse();
    const { text } = await renderRoute("team", TeamImage, {
      slug: LEAGUE,
      teamSlug: "aguilas",
    });

    expect(text).toContain("Águilas de la Sierra");
    expect(text).not.toContain("Ajenas");
    expect(text).toContain("1° Posición");
    expect(text).toContain("37 Puntos");
  });

  it.each([
    ["team-dark-color", "lobos"],
    ["team-invalid-color", "toros"],
  ])("equipo con color no apto (%s)", async (name, teamSlug) => {
    await renderRoute(name, TeamImage, { slug: LEAGUE, teamSlug });
  });

  it("jugador: club, dorsal y goles solo de partidos de la liga", async () => {
    const { text } = await renderRoute("player", PlayerImage, {
      slug: LEAGUE,
      playerId: "p1",
    });

    expect(text).toContain("José Luis Hernández Martínez");
    expect(text).toContain("Águilas de la Sierra");
    expect(text).toContain("#9");
    expect(text).toContain("2 Goles en la liga");
  });

  it("jugador sin foto, club ni goles", async () => {
    db.tables.match_events = [];
    const { text } = await renderRoute("player-empty", PlayerImage, {
      slug: LEAGUE,
      playerId: "p2",
    });

    expect(text).toContain("Ficha de Jugador");
    expect(text).not.toContain("Goles");
  });

  it("calendario: la jornada en juego, con caché corta", async () => {
    const { text, cache } = await renderRoute("matches", MatchesImage, {
      slug: LEAGUE,
    });

    expect(text).toContain("Jornada 13");
    expect(text).toContain("1 - 1");
    expect(cache).toContain("s-maxage=60,");
  });

  it("calendario: cuatro partidos de una jornada", async () => {
    db.tables.matches = [1, 2, 3, 4, 5].map((n) => ({
      ...db.tables.matches[0],
      id: `j-${n}`,
      home_score: n === 1 ? null : n,
      away_score: n === 1 ? null : 0,
      home_team_id: "lobos",
      away_team_id: "aguilas",
    }));
    const { text } = await renderRoute("matches-full", MatchesImage, {
      slug: LEAGUE,
    });

    expect(text).toContain("Sin marcador");
    expect(text).not.toMatch(/0 - 0/);
  });

  it("clubes: cuenta los activos y resume los que no caben", async () => {
    const { text } = await renderRoute("teams", TeamsImage, { slug: LEAGUE });

    expect(text).toContain("8 clubes en la liga");
    expect(text).toContain("+2 más");
  });

  it("clubes con escudos imposibles de comprimir", async () => {
    stubCdn(() => png(images.noise));
    await renderRoute("teams-noisy", TeamsImage, { slug: LEAGUE });
  });

  it("quiniela: próxima jornada", async () => {
    const { text } = await renderRoute("quiniela", QuinielaImage, {
      slug: LEAGUE,
    });

    expect(text).toContain("Pronostica la jornada");
    expect(text).toContain("Jornada 14");
    expect(text).toContain("Toros Neza");
  });

  it("nombres largos en mayúsculas y tres partidos por pronosticar", async () => {
    for (const team of db.tables.teams) {
      team.name = `DEPORTIVO MUNICIPAL ${String(team.id).toUpperCase()}`;
    }
    db.tables.leagues[0].name = "LIGA REGIONAL DE FÚTBOL AMATEUR LUIS PIRATA";
    db.tables.matches = [1, 2, 3].map((n) => ({
      ...db.tables.matches[3],
      id: `q-${n}`,
    }));

    await renderRoute("caps-league", LeagueImage, { slug: LEAGUE });
    await renderRoute("caps-standings", StandingsImage, { slug: LEAGUE });
    await renderRoute("caps-matches", MatchesImage, { slug: LEAGUE });
    await renderRoute("caps-quiniela", QuinielaImage, { slug: LEAGUE });
    await renderRoute("caps-team", TeamImage, {
      slug: LEAGUE,
      teamSlug: "aguilas",
    });
    await renderRoute("caps-match", MatchImage, {
      slug: LEAGUE,
      matchId: "q-1",
    });
  });

  it("liga sin temporada ni equipos: vacíos sin cifras inventadas", async () => {
    const params = { slug: "liga-vacia" };

    await renderRoute("empty-league", LeagueImage, params);
    const standings = await renderRoute("empty-standings", StandingsImage, params);
    const matches = await renderRoute("empty-matches", MatchesImage, params);
    const teams = await renderRoute("empty-teams", TeamsImage, params);
    const quiniela = await renderRoute("empty-quiniela", QuinielaImage, params);
    await renderRoute("empty-stats", StatsImage, params);

    expect(standings.text).toContain("Aún no hay tabla");
    expect(matches.text).toContain("Calendario por publicar");
    expect(teams.text).toContain("Clubes por confirmar");
    expect(quiniela.text).toContain("Entra y sigue");
  });
});

describe("respaldo genérico", { timeout: 60_000 }, () => {
  it.each(["liga-secreta", "liga-apagada", "no-existe"])(
    "no revela nada de %s en ninguna ruta",
    async (slug) => {
      const routes = [
        [LeagueImage, {}],
        [StandingsImage, {}],
        [StatsImage, {}],
        [MatchesImage, {}],
        [TeamsImage, {}],
        [QuinielaImage, {}],
        [MatchImage, { matchId: "m-score" }],
        [TeamImage, { teamSlug: "aguilas" }],
        [PlayerImage, { playerId: "p1" }],
      ] as const;

      for (const [route, params] of routes) {
        const { text, cache } = await renderRoute("fallback", route, {
          slug,
          ...params,
        });
        expect(text).toContain(FALLBACK);
        expect(text).not.toMatch(/Secreta|Apagada|Águilas|José/);
        expect(cache).toContain("s-maxage=60,");
      }
    }
  );

  it("no cruza partidos, equipos ni jugadores entre ligas", async () => {
    const results = [
      await renderRoute("cross-match", MatchImage, {
        slug: LEAGUE,
        matchId: "m-foreign",
      }),
      await renderRoute("cross-team", TeamImage, {
        slug: "otra-liga",
        teamSlug: "lobos",
      }),
      await renderRoute("cross-player", PlayerImage, {
        slug: LEAGUE,
        playerId: "p-ajeno",
      }),
    ];

    for (const { text } of results) expect(text).toContain(FALLBACK);
  });

  it("un error de la base no produce 500 ni afirma que no hay datos", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    db.failing.add("standings");

    const { text, cache } = await renderRoute("db-error", StandingsImage, {
      slug: LEAGUE,
    });

    expect(text).toContain(FALLBACK);
    expect(text).not.toContain("Aún no hay tabla");
    expect(cache).toContain("s-maxage=60,");
  });
});
