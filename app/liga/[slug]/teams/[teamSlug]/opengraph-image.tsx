import { fetchSafeImageDataUri } from "@/lib/og/fetch-image";
import {
  getOgLeague,
  getOgSeason,
  getOgStandings,
  getOgTeams,
} from "@/lib/og/liga-data";
import { ligaTop, renderLigaCard } from "@/lib/og/liga-render";
import {
  OgCanvas,
  OgCrest,
  OgFooter,
  OgMetricPill,
} from "@/lib/og/primitives";
import {
  OG_COLORS,
  OG_FONTS,
  resolveSafeAccentColor,
  truncateText,
} from "@/lib/og/tokens";
import { createPublicClient } from "@/lib/supabase/public";

export const runtime = "nodejs";
export const alt = "Club en FutPro Manager";
export const size = { width: 1080, height: 1080 };
export const contentType = "image/png";

const pillStyle = { alignItems: "center", padding: "10px 24px" } as const;

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string; teamSlug: string }>;
}) {
  const { slug, teamSlug } = await params;

  return renderLigaCard("team", async () => {
    const supabase = createPublicClient();
    const league = await getOgLeague(supabase, slug);
    if (!league) return null;

    const [season, teams] = await Promise.all([
      getOgSeason(supabase, league.id),
      getOgTeams(supabase, league.id),
    ]);
    const team = teams.find((item) => item.slug === teamSlug);
    if (!team) return null;

    const standings = season
      ? await getOgStandings(supabase, league.id, season.id, teams)
      : [];
    const position = standings.findIndex((row) => row.team_id === team.id);
    // Sin partidos jugados el orden es solo alfabético: no hay posición.
    const row = standings.some((item) => item.played > 0)
      ? standings[position]
      : undefined;

    const [leagueLogo, crest] = await Promise.all([
      fetchSafeImageDataUri(league.logo_url),
      fetchSafeImageDataUri(team.logo_url),
    ]);
    const accent = resolveSafeAccentColor(team.primary_color);

    return {
      element: (
        <OgCanvas
          top={ligaTop({
            name: league.name,
            logoDataUri: leagueLogo,
            title: "Club Oficial",
          })}
          center={
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
              }}
            >
              <OgCrest
                dataUri={crest}
                name={team.name}
                size={216}
                accent={accent}
              />
              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  marginTop: 18,
                  textAlign: "center",
                  fontFamily: OG_FONTS.display,
                  fontWeight: 800,
                  fontSize: 68,
                  lineHeight: 1.08,
                  wordBreak: "break-word",
                }}
              >
                {truncateText(team.name, 40)}
              </div>
              <div
                style={{
                  display: "flex",
                  width: 160,
                  height: 8,
                  marginTop: 18,
                  borderRadius: 4,
                  backgroundColor: accent,
                }}
              />
              {row ? (
                <div style={{ display: "flex", width: "100%", marginTop: 22 }}>
                  <OgMetricPill
                    value={`${position + 1}°`}
                    label="Posición"
                    accent={accent}
                    style={pillStyle}
                  />
                  <OgMetricPill
                    value={row.points}
                    label={row.points === 1 ? "Punto" : "Puntos"}
                    style={{ ...pillStyle, marginLeft: 20 }}
                  />
                  <OgMetricPill
                    value={row.played}
                    label="Jugados"
                    style={{ ...pillStyle, marginLeft: 20 }}
                  />
                </div>
              ) : (
                <div
                  style={{
                    display: "flex",
                    marginTop: 30,
                    fontSize: 32,
                    color: OG_COLORS.soft,
                  }}
                >
                  Plantilla, partidos y estadísticas
                </div>
              )}
            </div>
          }
          bottom={<OgFooter meta={season?.name} />}
        />
      ),
    };
  });
}
