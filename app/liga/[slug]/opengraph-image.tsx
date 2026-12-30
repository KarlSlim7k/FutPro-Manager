import { formatLeagueLocation } from "@/lib/leagues/format-location";
import { fetchSafeImageDataUri } from "@/lib/og/fetch-image";
import { getOgLeague, getOgSeason } from "@/lib/og/liga-data";
import { renderLigaCard } from "@/lib/og/liga-render";
import {
  OgCanvas,
  OgCrest,
  OgFooter,
  OgHeader,
  OgMetricPill,
} from "@/lib/og/primitives";
import { OG_COLORS, OG_FONTS, truncateText } from "@/lib/og/tokens";
import { createPublicClient } from "@/lib/supabase/public";

export const runtime = "nodejs";
export const alt = "Portal de liga en FutPro Manager";
export const size = { width: 1080, height: 1080 };
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return renderLigaCard("home", async () => {
    const supabase = createPublicClient();
    const league = await getOgLeague(supabase, slug);
    if (!league) return null;

    const season = await getOgSeason(supabase, league.id);

    let matchQuery = supabase
      .from("matches")
      .select("id", { count: "exact", head: true })
      .eq("league_id", league.id);
    if (season) matchQuery = matchQuery.eq("season_id", season.id);

    const [teams, matches, logo] = await Promise.all([
      supabase
        .from("teams")
        .select("id", { count: "exact", head: true })
        .eq("league_id", league.id)
        .eq("status", "active"),
      matchQuery,
      fetchSafeImageDataUri(league.logo_url),
    ]);
    if (teams.error) throw teams.error;
    if (matches.error) throw matches.error;

    return {
      element: (
        <OgCanvas
          top={
            <OgHeader
              badge="Portal de Liga"
              subtitle={formatLeagueLocation(league) || undefined}
            />
          }
          center={
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
              }}
            >
              <OgCrest dataUri={logo} name={league.name} size={176} />
              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  marginTop: 16,
                  textAlign: "center",
                  fontFamily: OG_FONTS.display,
                  fontWeight: 800,
                  fontSize: 64,
                  lineHeight: 1.1,
                  wordBreak: "break-word",
                }}
              >
                {truncateText(league.name, 44)}
              </div>
              {season ? (
                <div
                  style={{
                    display: "flex",
                    marginTop: 14,
                    padding: "6px 24px",
                    borderRadius: 999,
                    border: `2px solid ${OG_COLORS.accent}`,
                    fontSize: 28,
                    fontWeight: 700,
                    color: OG_COLORS.accent,
                  }}
                >
                  {truncateText(season.name, 40)}
                </div>
              ) : null}
              <div style={{ display: "flex", width: "100%", marginTop: 20 }}>
                <OgMetricPill
                  value={teams.count ?? 0}
                  label={teams.count === 1 ? "Equipo activo" : "Equipos activos"}
                  style={{ alignItems: "center", padding: "10px 24px" }}
                />
                <OgMetricPill
                  value={matches.count ?? 0}
                  label={matches.count === 1 ? "Partido" : "Partidos"}
                  style={{
                    alignItems: "center",
                    padding: "10px 24px",
                    marginLeft: 20,
                  }}
                />
              </div>
            </div>
          }
          bottom={<OgFooter meta="Tabla, partidos y goleo" />}
        />
      ),
    };
  });
}
