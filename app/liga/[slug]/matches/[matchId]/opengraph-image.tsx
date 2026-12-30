import {
  formatMatchDateTime,
  formatMatchDay,
} from "@/lib/dates/format-match-date";
import { fetchSafeImageDataUri } from "@/lib/og/fetch-image";
import { getOgLeague, unwrap } from "@/lib/og/liga-data";
import {
  formatScorers,
  visibleScore,
  type OgMatch,
} from "@/lib/og/liga-format";
import {
  LIGA_TOP_STYLE,
  renderLigaCard,
  SHORT_CACHE,
} from "@/lib/og/liga-render";
import {
  OgCanvas,
  OgCrest,
  OgFooter,
  OgHeader,
  OgStatusBadge,
} from "@/lib/og/primitives";
import { OG_COLORS, OG_FONTS, truncateText } from "@/lib/og/tokens";
import { createPublicClient } from "@/lib/supabase/public";

export const runtime = "nodejs";
export const alt = "Partido en FutPro Manager";
export const size = { width: 1080, height: 1080 };
export const contentType = "image/png";

type MatchRow = OgMatch & { venue_id: string | null };

const CREST = 232;

function TeamColumn({ name, logo }: { name: string; logo: string | null }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        width: 288,
      }}
    >
      <OgCrest dataUri={logo} name={name} size={CREST} />
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          width: 288,
          marginTop: 28,
          textAlign: "center",
          fontSize: 38,
          fontWeight: 700,
          lineHeight: 1.2,
          wordBreak: "break-word",
        }}
      >
        {truncateText(name, 28)}
      </div>
    </div>
  );
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string; matchId: string }>;
}) {
  const { slug, matchId } = await params;

  return renderLigaCard("match", async () => {
    const supabase = createPublicClient();
    const league = await getOgLeague(supabase, slug);
    if (!league) return null;

    const match = unwrap<MatchRow | null>(
      await supabase
        .from("matches")
        .select(
          "id, status, scheduled_at, round_name, venue_id, home_team_id, away_team_id, home_score, away_score"
        )
        .eq("id", matchId)
        .eq("league_id", league.id)
        .maybeSingle()
    );
    if (!match) return null;

    const hasEvents =
      match.status === "completed" || match.status === "in_progress";

    // Sede y goleadores son adorno: si fallan, la tarjeta sale sin ellos.
    const [teamsResult, venueResult, goalsResult] = await Promise.all([
      supabase
        .from("teams")
        .select("id, name, logo_url")
        .eq("league_id", league.id)
        .in("id", [match.home_team_id, match.away_team_id]),
      match.venue_id
        ? supabase
            .from("venues")
            .select("name")
            .eq("id", match.venue_id)
            .eq("league_id", league.id)
            .maybeSingle()
        : null,
      hasEvents
        ? supabase
            .from("match_events")
            .select("player_id, event_type, minute")
            .eq("match_id", match.id)
            .in("event_type", ["goal", "penalty_goal"])
            .not("player_id", "is", null)
            .order("minute", { ascending: true })
            .limit(3)
        : null,
    ]);

    const teams = unwrap<
      { id: string; name: string; logo_url: string | null }[]
    >(teamsResult);
    const home = teams.find((team) => team.id === match.home_team_id);
    const away = teams.find((team) => team.id === match.away_team_id);
    const venue = (venueResult?.data ?? null) as { name: string } | null;
    const goals = (goalsResult?.data ?? []) as {
      player_id: string;
      event_type: string;
      minute: number | null;
    }[];

    const playersResult = goals.length
      ? await supabase
          .from("players")
          .select("id, full_name")
          .eq("league_id", league.id)
          .in(
            "id",
            goals.map((goal) => goal.player_id)
          )
      : null;
    const playerNames = new Map(
      (
        (playersResult?.data ?? []) as { id: string; full_name: string }[]
      ).map((player) => [player.id, player.full_name])
    );
    const scorers = formatScorers(
      goals.flatMap((goal) => {
        const name = playerNames.get(goal.player_id);
        return name
          ? [
              {
                playerId: goal.player_id,
                name: truncateText(name, 28),
                minute: goal.minute,
                penalty: goal.event_type === "penalty_goal",
              },
            ]
          : [];
      })
    );

    const [leagueLogo, homeLogo, awayLogo] = await Promise.all([
      fetchSafeImageDataUri(league.logo_url),
      fetchSafeImageDataUri(home?.logo_url),
      fetchSafeImageDataUri(away?.logo_url),
    ]);

    const score = visibleScore(match);
    const scoreText = score ? `${score.home} - ${score.away}` : null;
    const headline =
      scoreText ?? (hasEvents ? "Sin marcador" : "VS");
    const when = !match.scheduled_at
      ? "Fecha por confirmar"
      : score
        ? formatMatchDay(match.scheduled_at)
        : formatMatchDateTime(match.scheduled_at);

    return {
      ...(match.status === "in_progress" ? SHORT_CACHE : {}),
      element: (
        <OgCanvas
          top={
            <div style={LIGA_TOP_STYLE}>
              <OgHeader
                name={league.name}
                logoDataUri={leagueLogo}
                subtitle={match.round_name ?? undefined}
              />
              <div style={{ display: "flex", marginTop: 14 }}>
                <OgStatusBadge status={match.status} />
              </div>
            </div>
          }
          center={
            <div
              style={{
                display: "flex",
                alignItems: "flex-start",
                justifyContent: "space-between",
                width: "100%",
              }}
            >
              <TeamColumn name={home?.name ?? "Local"} logo={homeLogo} />
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 360,
                  height: CREST,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    fontFamily: OG_FONTS.display,
                    fontWeight: 800,
                    fontSize: scoreText
                      ? scoreText.length > 5
                        ? 104
                        : 144
                      : hasEvents
                        ? 52
                        : 112,
                    lineHeight: 1.1,
                    color: scoreText ? OG_COLORS.ink : OG_COLORS.soft,
                  }}
                >
                  {headline}
                </div>
                {when ? (
                  <div
                    style={{
                      display: "flex",
                      marginTop: 10,
                      fontSize: 27,
                      color: OG_COLORS.soft,
                    }}
                  >
                    {when}
                  </div>
                ) : null}
              </div>
              <TeamColumn name={away?.name ?? "Visitante"} logo={awayLogo} />
            </div>
          }
          bottom={
            <div
              style={{ display: "flex", flexDirection: "column", width: "100%" }}
            >
              {scorers ? (
                <div
                  style={{
                    display: "flex",
                    justifyContent: "center",
                    marginBottom: 24,
                    textAlign: "center",
                    fontSize: 28,
                    fontWeight: 700,
                    lineHeight: 1.3,
                    textWrap: "balance",
                  }}
                >
                  {truncateText(`Goles: ${scorers}`, 110)}
                </div>
              ) : null}
              <OgFooter meta={venue?.name ?? "Sede por confirmar"} />
            </div>
          }
        />
      ),
    };
  });
}
