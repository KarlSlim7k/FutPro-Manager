/* eslint-disable @next/next/no-img-element, jsx-a11y/alt-text -- Satori solo entiende <img>. */
import { fetchSafeImageDataUri } from "@/lib/og/fetch-image";
import { getOgLeague, getOgSeason, unwrap } from "@/lib/og/liga-data";
import { pickRegistration } from "@/lib/og/liga-format";
import { ligaTop, renderLigaCard } from "@/lib/og/liga-render";
import {
  OgCanvas,
  OgCrest,
  OgFooter,
  OgMetricPill,
} from "@/lib/og/primitives";
import { OG_COLORS, OG_FONTS, truncateText } from "@/lib/og/tokens";
import { createPublicClient } from "@/lib/supabase/public";

export const runtime = "nodejs";
export const alt = "Ficha de jugador en FutPro Manager";
export const size = { width: 1080, height: 1080 };
export const contentType = "image/png";

const PHOTO = 224;

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string; playerId: string }>;
}) {
  const { slug, playerId } = await params;

  return renderLigaCard("player", async () => {
    const supabase = createPublicClient();
    const league = await getOgLeague(supabase, slug);
    if (!league) return null;

    const player = unwrap<{
      id: string;
      full_name: string;
      photo_url: string | null;
      preferred_position: string | null;
    } | null>(
      await supabase
        .from("players")
        .select("id, full_name, photo_url, preferred_position")
        .eq("league_id", league.id)
        .eq("id", playerId)
        .maybeSingle()
    );
    if (!player) return null;

    const [season, registrationResult, eventsResult] = await Promise.all([
      getOgSeason(supabase, league.id),
      supabase
        .from("player_team_registrations")
        .select("team_id, season_id, status, jersey_number")
        .eq("player_id", player.id)
        .order("registered_at", { ascending: false }),
      supabase
        .from("match_events")
        .select("match_id")
        .eq("player_id", player.id)
        .in("event_type", ["goal", "penalty_goal"]),
    ]);

    const registrations = unwrap<
      {
        team_id: string;
        season_id: string;
        status: string;
        jersey_number: number | null;
      }[]
    >(registrationResult);
    const events = unwrap<{ match_id: string }[]>(eventsResult);

    // Solo cuentan equipos y partidos de esta liga.
    const [teamsResult, matchesResult] = await Promise.all([
      registrations.length
        ? supabase
            .from("teams")
            .select("id, name, logo_url")
            .eq("league_id", league.id)
            .in(
              "id",
              registrations.map((item) => item.team_id)
            )
        : { data: [], error: null },
      events.length
        ? supabase
            .from("matches")
            .select("id")
            .eq("league_id", league.id)
            .in("id", [...new Set(events.map((event) => event.match_id))])
        : { data: [], error: null },
    ]);

    const teams = unwrap<
      { id: string; name: string; logo_url: string | null }[]
    >(teamsResult);
    const teamsById = new Map(teams.map((team) => [team.id, team]));
    const registration = pickRegistration(
      registrations.filter((item) => teamsById.has(item.team_id)),
      season?.id ?? null
    );
    const team = registration ? teamsById.get(registration.team_id) : undefined;
    const matchIds = new Set(
      unwrap<{ id: string }[]>(matchesResult).map((match) => match.id)
    );
    const goals = events.filter((event) => matchIds.has(event.match_id)).length;

    const [leagueLogo, photo, crest] = await Promise.all([
      fetchSafeImageDataUri(league.logo_url),
      fetchSafeImageDataUri(player.photo_url, { maxSizePx: 320 }),
      fetchSafeImageDataUri(team?.logo_url, { maxSizePx: 96 }),
    ]);

    const jersey = registration?.jersey_number;

    return {
      element: (
        <OgCanvas
          top={ligaTop({
            name: league.name,
            logoDataUri: leagueLogo,
            title: player.preferred_position?.trim() || "Ficha de Jugador",
          })}
          center={
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
              }}
            >
              {photo ? (
                <img
                  src={photo}
                  width={PHOTO}
                  height={PHOTO}
                  style={{
                    borderRadius: PHOTO / 2,
                    border: `4px solid ${OG_COLORS.accent}`,
                    objectFit: "cover",
                  }}
                />
              ) : (
                <OgCrest name={player.full_name} size={PHOTO} />
              )}
              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  marginTop: 16,
                  textAlign: "center",
                  fontFamily: OG_FONTS.display,
                  fontWeight: 800,
                  fontSize: 60,
                  lineHeight: 1.1,
                  wordBreak: "break-word",
                }}
              >
                {truncateText(player.full_name, 44)}
              </div>
              {team ? (
                <div
                  style={{ display: "flex", alignItems: "center", marginTop: 14 }}
                >
                  <OgCrest dataUri={crest} name={team.name} size={60} />
                  <div
                    style={{
                      display: "flex",
                      marginLeft: 16,
                      fontSize: 34,
                      fontWeight: 700,
                    }}
                  >
                    {truncateText(team.name, 30)}
                  </div>
                  {jersey !== null && jersey !== undefined ? (
                    <div
                      style={{
                        display: "flex",
                        marginLeft: 16,
                        padding: "4px 18px",
                        borderRadius: 14,
                        border: `2px solid ${OG_COLORS.accent}`,
                        fontFamily: OG_FONTS.display,
                        fontWeight: 800,
                        fontSize: 34,
                        color: OG_COLORS.accent,
                      }}
                    >
                      {`#${jersey}`}
                    </div>
                  ) : null}
                </div>
              ) : null}
              {goals > 0 ? (
                <div style={{ display: "flex", width: 360, marginTop: 16 }}>
                  <OgMetricPill
                    value={goals}
                    label={goals === 1 ? "Gol en la liga" : "Goles en la liga"}
                    style={{ alignItems: "center", padding: "8px 24px" }}
                  />
                </div>
              ) : null}
            </div>
          }
          bottom={<OgFooter meta="Perfil deportivo oficial" />}
        />
      ),
    };
  });
}
