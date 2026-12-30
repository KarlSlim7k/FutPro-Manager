import {
  formatMatchDateTime,
  formatMatchDay,
} from "@/lib/dates/format-match-date";
import { MATCH_STATUS_LABELS } from "@/lib/labels/status-labels";
import { fetchSafeImageDataUri } from "@/lib/og/fetch-image";
import {
  getOgLeague,
  getOgMatches,
  getOgSeason,
  getOgTeams,
} from "@/lib/og/liga-data";
import {
  selectHighlightMatches,
  visibleScore,
  type OgMatch,
} from "@/lib/og/liga-format";
import {
  ligaEmpty,
  ligaTop,
  renderLigaCard,
  SHORT_CACHE,
} from "@/lib/og/liga-render";
import { OgCanvas, OgFooter } from "@/lib/og/primitives";
import { OG_COLORS, OG_FONTS, truncateText } from "@/lib/og/tokens";
import { createPublicClient } from "@/lib/supabase/public";

export const runtime = "nodejs";
export const alt = "Calendario y resultados en FutPro Manager";
export const size = { width: 1080, height: 1080 };
export const contentType = "image/png";

/** Texto bajo el marcador; fecha y hora van en líneas separadas. */
function caption(match: OgMatch): string[] {
  if (match.status === "in_progress") return [MATCH_STATUS_LABELS.in_progress];
  if (match.status === "completed") {
    if (!visibleScore(match)) return ["Sin marcador"];
    return [
      formatMatchDay(match.scheduled_at) ?? MATCH_STATUS_LABELS.completed,
    ];
  }
  if (match.status === "scheduled") {
    return match.scheduled_at
      ? formatMatchDateTime(match.scheduled_at).split(", ")
      : ["Por confirmar"];
  }
  return [MATCH_STATUS_LABELS[match.status]];
}

function TeamName({ name, align }: { name: string; align: "left" | "right" }) {
  return (
    <div
      style={{
        display: "flex",
        justifyContent: align === "right" ? "flex-end" : "flex-start",
        width: 320,
        textAlign: align,
        fontSize: 32,
        fontWeight: 700,
        lineHeight: 1.2,
        wordBreak: "break-word",
      }}
    >
      {truncateText(name, 32)}
    </div>
  );
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return renderLigaCard("matches", async () => {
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
    const { roundName, matches } = selectHighlightMatches(all);
    const names = new Map(teams.map((team) => [team.id, team.name]));
    const leagueLogo = await fetchSafeImageDataUri(league.logo_url);
    const live = matches.some((match) => match.status === "in_progress");

    return {
      ...(live ? SHORT_CACHE : {}),
      element: (
        <OgCanvas
          top={ligaTop({
            name: league.name,
            logoDataUri: leagueLogo,
            title: roundName ?? "Calendario y Resultados",
          })}
          center={
            matches.length === 0 ? (
              ligaEmpty(
                "Calendario por publicar",
                "Aquí aparecerán los próximos partidos"
              )
            ) : (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  width: "100%",
                }}
              >
                {matches.map((match, index) => {
                  const score = visibleScore(match);
                  return (
                    <div
                      key={match.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        height: 122,
                        marginTop: index === 0 ? 0 : 14,
                        padding: "0 20px",
                        borderRadius: 20,
                        border: `2px solid ${
                          match.status === "in_progress"
                            ? OG_COLORS.bad
                            : OG_COLORS.line
                        }`,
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
                          width: 250,
                        }}
                      >
                        <div
                          style={{
                            display: "flex",
                            fontFamily: OG_FONTS.display,
                            fontWeight: 800,
                            fontSize: score ? 50 : 36,
                            lineHeight: 1.15,
                            color: score ? OG_COLORS.ink : OG_COLORS.accent,
                          }}
                        >
                          {score ? `${score.home} - ${score.away}` : "vs"}
                        </div>
                        {caption(match).map((line) => (
                          <div
                            key={line}
                            style={{
                              display: "flex",
                              fontSize: 21,
                              lineHeight: 1.25,
                              color:
                                match.status === "in_progress"
                                  ? OG_COLORS.bad
                                  : OG_COLORS.soft,
                            }}
                          >
                            {line}
                          </div>
                        ))}
                      </div>
                      <TeamName
                        name={names.get(match.away_team_id) ?? "Visitante"}
                        align="left"
                      />
                    </div>
                  );
                })}
              </div>
            )
          }
          bottom={<OgFooter meta={season?.name} />}
        />
      ),
    };
  });
}
