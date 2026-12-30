import { fetchSafeImageDataUri } from "@/lib/og/fetch-image";
import {
  getOgLeague,
  getOgSeason,
  getOgStandings,
  getOgTeams,
} from "@/lib/og/liga-data";
import { countLabel, formatGoalDifference } from "@/lib/og/liga-format";
import { ligaEmpty, ligaTop, renderLigaCard } from "@/lib/og/liga-render";
import { OgCanvas, OgCrest, OgFooter } from "@/lib/og/primitives";
import { OG_COLORS, OG_FONTS, truncateText } from "@/lib/og/tokens";
import { createPublicClient } from "@/lib/supabase/public";

export const runtime = "nodejs";
export const alt = "Tabla de posiciones en FutPro Manager";
export const size = { width: 1080, height: 1080 };
export const contentType = "image/png";

const COLUMN = { position: 72, crest: 72, played: 96, difference: 120, points: 124 };

function Cell({
  width,
  children,
}: {
  width: number;
  children: string;
}) {
  return (
    <div style={{ display: "flex", justifyContent: "center", width }}>
      {children}
    </div>
  );
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return renderLigaCard("standings", async () => {
    const supabase = createPublicClient();
    const league = await getOgLeague(supabase, slug);
    if (!league) return null;

    const [season, teams] = await Promise.all([
      getOgSeason(supabase, league.id),
      getOgTeams(supabase, league.id),
    ]);
    const standings = season
      ? await getOgStandings(supabase, league.id, season.id, teams)
      : [];
    const top = standings.slice(0, 5);

    const [leagueLogo, ...crests] = await Promise.all([
      fetchSafeImageDataUri(league.logo_url),
      ...top.map((row) =>
        fetchSafeImageDataUri(row.team?.logo_url, { maxSizePx: 96 })
      ),
    ]);

    const teamCount =
      standings.length ||
      teams.filter((team) => team.status === "active").length;

    return {
      element: (
        <OgCanvas
          top={ligaTop({
            name: league.name,
            logoDataUri: leagueLogo,
            subtitle: season?.name,
            title: "Tabla de Posiciones",
          })}
          center={
            top.length === 0 ? (
              ligaEmpty(
                "Aún no hay tabla",
                "Se publicará con los primeros resultados"
              )
            ) : (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  width: "100%",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    height: 44,
                    padding: "0 16px",
                    fontSize: 24,
                    fontWeight: 700,
                    color: OG_COLORS.soft,
                  }}
                >
                  <Cell width={COLUMN.position}>Pos</Cell>
                  <div style={{ display: "flex", flex: 1, marginLeft: 8 }}>
                    Equipo
                  </div>
                  <Cell width={COLUMN.played}>PJ</Cell>
                  <Cell width={COLUMN.difference}>DG</Cell>
                  <Cell width={COLUMN.points}>PTS</Cell>
                </div>
                {top.map((row, index) => (
                  <div
                    key={row.team_id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      height: 90,
                      marginTop: 10,
                      padding: "0 16px",
                      borderRadius: 18,
                      border: `2px solid ${
                        index === 0 ? OG_COLORS.accent : OG_COLORS.line
                      }`,
                      backgroundColor: OG_COLORS.card,
                      fontSize: 32,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "center",
                        width: COLUMN.position,
                        fontFamily: OG_FONTS.display,
                        fontWeight: 800,
                        fontSize: 40,
                        color: index === 0 ? OG_COLORS.accent : OG_COLORS.soft,
                      }}
                    >
                      {String(index + 1)}
                    </div>
                    <div style={{ display: "flex", width: COLUMN.crest }}>
                      <OgCrest
                        dataUri={crests[index]}
                        name={row.teamName}
                        size={60}
                      />
                    </div>
                    <div
                      style={{
                        display: "block",
                        flex: 1,
                        minWidth: 0,
                        marginLeft: 12,
                        fontWeight: 700,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {truncateText(row.teamName, 30)}
                    </div>
                    <Cell width={COLUMN.played}>{String(row.played)}</Cell>
                    <Cell width={COLUMN.difference}>
                      {formatGoalDifference(row.goal_difference)}
                    </Cell>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "center",
                        width: COLUMN.points,
                        fontFamily: OG_FONTS.display,
                        fontWeight: 800,
                        fontSize: 46,
                      }}
                    >
                      {String(row.points)}
                    </div>
                  </div>
                ))}
              </div>
            )
          }
          bottom={
            <OgFooter
              meta={
                teamCount
                  ? countLabel(teamCount, "equipo", "equipos")
                  : undefined
              }
            />
          }
        />
      ),
    };
  });
}
