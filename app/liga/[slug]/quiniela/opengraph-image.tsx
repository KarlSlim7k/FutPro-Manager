import { formatMatchDay } from "@/lib/dates/format-match-date";
import { fetchSafeImageDataUri } from "@/lib/og/fetch-image";
import {
  getOgLeague,
  getOgMatches,
  getOgSeason,
  getOgTeams,
} from "@/lib/og/liga-data";
import { selectQuinielaMatches } from "@/lib/og/liga-format";
import { ligaTop, renderLigaCard } from "@/lib/og/liga-render";
import { OgCanvas, OgFooter } from "@/lib/og/primitives";
import { OG_COLORS, OG_FONTS, truncateText } from "@/lib/og/tokens";
import { createPublicClient } from "@/lib/supabase/public";

export const runtime = "nodejs";
export const alt = "Quiniela de aficionados en FutPro Manager";
export const size = { width: 1080, height: 1080 };
export const contentType = "image/png";

function TeamName({ name, align }: { name: string; align: "left" | "right" }) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: align === "right" ? "flex-end" : "flex-start",
        width: 385,
        textAlign: align,
        fontSize: 30,
        fontWeight: 700,
        lineHeight: 1.15,
        wordBreak: "break-word",
      }}
    >
      {truncateText(name, 36)}
    </div>
  );
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return renderLigaCard("quiniela", async () => {
    const supabase = createPublicClient();
    const league = await getOgLeague(supabase, slug);
    if (!league) return null;

    const [season, teams] = await Promise.all([
      getOgSeason(supabase, league.id),
      getOgTeams(supabase, league.id),
    ]);
    const all = season
      ? await getOgMatches(supabase, league.id, season.id)
      : [];
    const { roundName, matches } = selectQuinielaMatches(all);
    const names = new Map(teams.map((team) => [team.id, team.name]));
    const leagueLogo = await fetchSafeImageDataUri(league.logo_url);

    return {
      element: (
        <OgCanvas
          top={ligaTop({
            name: league.name,
            logoDataUri: leagueLogo,
            title: "Quiniela Aficionados",
          })}
          center={
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                width: "100%",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  textAlign: "center",
                  fontFamily: OG_FONTS.display,
                  fontWeight: 800,
                  fontSize: matches.length ? 72 : 104,
                  lineHeight: 1.08,
                  textWrap: "balance",
                }}
              >
                Pronostica la jornada
              </div>
              {matches.length === 0 ? (
                <div
                  style={{
                    display: "flex",
                    justifyContent: "center",
                    marginTop: 32,
                    textAlign: "center",
                    fontSize: 34,
                    color: OG_COLORS.soft,
                    textWrap: "balance",
                  }}
                >
                  Entra y sigue la próxima fecha de tu liga
                </div>
              ) : (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    width: "100%",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      marginTop: 10,
                      fontSize: 32,
                      fontWeight: 700,
                      color: OG_COLORS.warn,
                    }}
                  >
                    {truncateText(roundName ?? "Próximos partidos", 40)}
                  </div>
                  {matches.map((match, index) => (
                    <div
                      key={match.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        width: "100%",
                        height: 104,
                        marginTop: index === 0 ? 28 : 14,
                        padding: "0 24px",
                        borderRadius: 20,
                        border: `2px solid ${OG_COLORS.line}`,
                        backgroundColor: OG_COLORS.card,
                      }}
                    >
                      <TeamName
                        name={names.get(match.home_team_id) ?? "Local"}
                        align="right"
                      />
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          width: 100,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            fontFamily: OG_FONTS.display,
                            fontWeight: 800,
                            fontSize: 36,
                            color: OG_COLORS.accent,
                          }}
                        >
                          vs
                        </div>
                        <div
                          style={{
                            display: "flex",
                            fontSize: 20,
                            color: OG_COLORS.soft,
                          }}
                        >
                          {formatMatchDay(match.scheduled_at) ?? ""}
                        </div>
                      </div>
                      <TeamName
                        name={names.get(match.away_team_id) ?? "Visitante"}
                        align="left"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          }
          bottom={<OgFooter meta="Gratis para la afición" />}
        />
      ),
    };
  });
}
