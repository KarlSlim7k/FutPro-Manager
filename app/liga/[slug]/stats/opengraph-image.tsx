import { fetchSafeImageDataUri } from "@/lib/og/fetch-image";
import { getOgLeague, getOgSeason } from "@/lib/og/liga-data";
import { countLabel } from "@/lib/og/liga-format";
import { ligaEmpty, ligaTop, renderLigaCard } from "@/lib/og/liga-render";
import { OgCanvas, OgFooter, OgMetricPill } from "@/lib/og/primitives";
import { OG_COLORS, OG_FONTS, truncateText } from "@/lib/og/tokens";
import { getSeasonStats } from "@/lib/stats/get-season-stats";
import { createPublicClient } from "@/lib/supabase/public";

export const runtime = "nodejs";
export const alt = "Líderes de temporada en FutPro Manager";
export const size = { width: 1080, height: 1080 };
export const contentType = "image/png";

function Highlight({
  label,
  name,
  value,
}: {
  label: string;
  name: string;
  value: string;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        width: "100%",
        height: 100,
        padding: "0 32px",
        borderRadius: 999,
        border: `2px solid ${OG_COLORS.warn}`,
        backgroundColor: OG_COLORS.card,
      }}
    >
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div
          style={{
            display: "flex",
            fontSize: 22,
            fontWeight: 700,
            color: OG_COLORS.warn,
          }}
        >
          {label}
        </div>
        <div style={{ display: "flex", fontSize: 32, fontWeight: 700 }}>
          {truncateText(name, 30)}
        </div>
      </div>
      <div
        style={{
          display: "flex",
          fontFamily: OG_FONTS.display,
          fontWeight: 800,
          fontSize: 36,
        }}
      >
        {value}
      </div>
    </div>
  );
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return renderLigaCard("stats", async () => {
    const supabase = createPublicClient();
    const league = await getOgLeague(supabase, slug);
    if (!league) return null;

    const season = await getOgSeason(supabase, league.id);
    const [stats, leagueLogo] = await Promise.all([
      season
        ? getSeasonStats({ supabase, leagueId: league.id, seasonId: season.id })
        : null,
      fetchSafeImageDataUri(league.logo_url),
    ]);

    const scorers = stats?.topScorers.slice(0, 3) ?? [];
    const assist = stats?.topAssists[0];
    const cleanSheet = stats?.cleanSheets[0];
    const highlight = assist ? (
      <Highlight
        label="Máximo asistente"
        name={assist.playerName}
        value={countLabel(assist.assists, "asistencia", "asistencias")}
      />
    ) : cleanSheet && cleanSheet.cleanSheets > 0 ? (
      <Highlight
        label="Valla invicta"
        name={cleanSheet.teamName}
        value={countLabel(cleanSheet.cleanSheets, "partido", "partidos")}
      />
    ) : null;
    const overview = stats?.overview;

    return {
      element: (
        <OgCanvas
          top={ligaTop({
            name: league.name,
            logoDataUri: leagueLogo,
            subtitle: season?.name,
            title: "Líderes de Temporada",
          })}
          center={
            <div
              style={{ display: "flex", flexDirection: "column", width: "100%" }}
            >
              {scorers.length > 0 ? (
                scorers.map((scorer, index) => (
                  <div
                    key={scorer.playerId}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      height: 120,
                      marginBottom: 14,
                      padding: "0 32px",
                      borderRadius: 22,
                      border: `2px solid ${
                        index === 0 ? OG_COLORS.accent : OG_COLORS.line
                      }`,
                      backgroundColor: OG_COLORS.card,
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        width: 72,
                        fontFamily: OG_FONTS.display,
                        fontWeight: 800,
                        fontSize: 56,
                        color: index === 0 ? OG_COLORS.accent : OG_COLORS.soft,
                      }}
                    >
                      {String(index + 1)}
                    </div>
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        flex: 1,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          fontSize: 40,
                          fontWeight: 700,
                        }}
                      >
                        {truncateText(scorer.playerName, 30)}
                      </div>
                      <div
                        style={{
                          display: "flex",
                          fontSize: 26,
                          color: OG_COLORS.soft,
                        }}
                      >
                        {truncateText(scorer.teamName, 36)}
                      </div>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        width: 110,
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          fontFamily: OG_FONTS.display,
                          fontWeight: 800,
                          fontSize: 56,
                          lineHeight: 1,
                        }}
                      >
                        {String(scorer.totalGoals)}
                      </div>
                      <div
                        style={{
                          display: "flex",
                          fontSize: 22,
                          color: OG_COLORS.soft,
                        }}
                      >
                        {scorer.totalGoals === 1 ? "gol" : "goles"}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    marginBottom: 32,
                  }}
                >
                  {ligaEmpty(
                    "Goleo por definir",
                    "Aún no hay goleadores registrados"
                  )}
                  {overview && overview.completedMatches > 0 ? (
                    <div
                      style={{ display: "flex", width: "100%", marginTop: 32 }}
                    >
                      <OgMetricPill
                        value={overview.totalGoals}
                        label="Goles"
                        style={{ alignItems: "center" }}
                      />
                      <OgMetricPill
                        value={overview.completedMatches}
                        label="Con marcador"
                        style={{ alignItems: "center", marginLeft: 20 }}
                      />
                    </div>
                  ) : null}
                </div>
              )}
              {highlight}
            </div>
          }
          bottom={<OgFooter meta="Goleo · Asistencias · Fair Play" />}
        />
      ),
    };
  });
}
