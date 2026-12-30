import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { FallbackImage } from "@/components/ui/fallback-image";
import { LoadErrorNotice } from "@/components/dashboard/load-error-notice";
import { createClient } from "@/lib/supabase/server";
import { TextLink } from "@/components/ui/text-link";
import { PrintCedulaButton } from "@/components/matches/print-cedula-button";
import { MobileCedulaTabs } from "@/components/matches/mobile-cedula-tabs";
import { CedulaSignaturesSection } from "@/components/matches/cedula-signatures-section";
import { getMatchEventTypeLabel } from "@/components/matches/match-event-type-badge";
import { CedulaScore } from "@/components/matches/cedula-score";
import { MATCH_STATUS_LABELS } from "@/lib/labels/status-labels";
import type { League, Match, Season, Team, Venue, Profile, PlayerTeamRegistration, Player, MatchEvent } from "@/types/database";
import { formatInstant } from "@/lib/dates/format-panel-date";

interface MatchCedulaPageProps {
  params: Promise<{ slug: string; matchId: string }>;
}

function formatDateTime(date: string | null) {
  return formatInstant(date, { dateStyle: "full", timeStyle: "short" });
}

export default async function MatchCedulaPage({ params }: MatchCedulaPageProps) {
  const { slug, matchId } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: leagueData, error: leagueError } = await supabase
    .from("leagues")
    .select("id, name, slug, logo_url, region, city")
    .eq("slug", slug)
    .maybeSingle();

  if (leagueError || !leagueData) {
    notFound();
  }

  const league = leagueData as Pick<League, "id" | "name" | "slug" | "logo_url" | "region" | "city">;

  const { data: matchData, error: matchError } = await supabase
    .from("matches")
    .select("id, league_id, season_id, home_team_id, away_team_id, venue_id, referee_id, scheduled_at, status, home_score, away_score, round_name, home_penalty_score, away_penalty_score")
    .eq("league_id", league.id)
    .eq("id", matchId)
    .maybeSingle();

  if (matchError || !matchData) {
    notFound();
  }

  const match = matchData as Pick<
    Match,
    | "id"
    | "league_id"
    | "season_id"
    | "home_team_id"
    | "away_team_id"
    | "venue_id"
    | "referee_id"
    | "scheduled_at"
    | "status"
    | "home_score"
    | "away_score"
    | "round_name"
    | "home_penalty_score"
    | "away_penalty_score"
  >;

  // Una consulta caída no puede pasar por "no hay datos": la cédula se imprime y se firma.
  let loadFailed = false;
  const reportError = (source: string, error: { code?: string; message: string } | null) => {
    if (!error) return;
    loadFailed = true;
    console.error(`Cédula arbitral: no se pudo cargar ${source}`, {
      code: error.code,
      message: error.message,
    });
  };

  // Consultas complementarias
  const [seasonRes, teamsRes, venueRes, refereeRes, registrationsRes, eventsRes, officialsRes] = await Promise.all([
    supabase.from("seasons").select("id, name").eq("id", match.season_id).maybeSingle(),
    supabase.from("teams").select("id, name, slug, logo_url").in("id", [match.home_team_id, match.away_team_id]),
    match.venue_id ? supabase.from("venues").select("id, name, address").eq("id", match.venue_id).maybeSingle() : Promise.resolve({ data: null, error: null }),
    match.referee_id ? supabase.from("profiles").select("id, full_name").eq("id", match.referee_id).maybeSingle() : Promise.resolve({ data: null, error: null }),
    supabase
      .from("player_team_registrations")
      .select("id, player_id, team_id, jersey_number, status")
      .eq("season_id", match.season_id)
      .in("team_id", [match.home_team_id, match.away_team_id])
      .eq("status", "active"),
    supabase
      .from("match_events")
      .select("id, match_id, team_id, player_id, event_type, minute, notes")
      .eq("match_id", match.id)
      .order("minute", { ascending: true }),
    supabase
      .from("match_officials")
      .select("id, role, profile_id")
      .eq("match_id", match.id),
  ]);

  reportError("la temporada", seasonRes.error);
  reportError("los equipos", teamsRes.error);
  reportError("la sede", venueRes.error);
  reportError("el árbitro", refereeRes.error);
  reportError("las plantillas", registrationsRes.error);
  reportError("los eventos", eventsRes.error);
  reportError("el cuerpo arbitral", officialsRes.error);

  const season = seasonRes.data as Pick<Season, "id" | "name"> | null;
  const teams = (teamsRes.data ?? []) as Pick<Team, "id" | "name" | "slug" | "logo_url">[];
  const venue = venueRes.data as Pick<Venue, "id" | "name" | "address"> | null;
  const referee = refereeRes.data as Pick<Profile, "id" | "full_name"> | null;
  const registrations = (registrationsRes.data ?? []) as Pick<PlayerTeamRegistration, "id" | "player_id" | "team_id" | "jersey_number" | "status">[];
  const events = (eventsRes.data ?? []) as Pick<MatchEvent, "id" | "match_id" | "team_id" | "player_id" | "event_type" | "minute" | "notes">[];
  const rawOfficials = (officialsRes.data ?? []) as Array<{ id: string; role: string; profile_id: string }>;

  const officialProfileIds = [
    ...new Set([
      ...rawOfficials.map((o) => o.profile_id),
      ...(match.referee_id ? [match.referee_id] : []),
    ]),
  ];

  let officialsProfileMap = new Map<string, string>();
  if (officialProfileIds.length > 0) {
    const { data: offProfiles, error: offProfilesError } = await supabase
      .from("profiles")
      .select("id, full_name")
      .in("id", officialProfileIds);
    reportError("los nombres de los árbitros", offProfilesError);
    if (offProfiles) {
      officialsProfileMap = new Map(
        offProfiles.map((p) => [p.id, p.full_name || `Usuario ${p.id.slice(0, 8)}...`])
      );
    }
  }

  const headRefId =
    rawOfficials.find((o) => o.role === "head_referee")?.profile_id ?? match.referee_id;
  const firstAstId =
    rawOfficials.find((o) => o.role === "first_assistant")?.profile_id;
  const secondAstId =
    rawOfficials.find((o) => o.role === "second_assistant")?.profile_id;
  const fourthOffId =
    rawOfficials.find((o) => o.role === "fourth_official")?.profile_id;

  const headRefName = headRefId
    ? officialsProfileMap.get(headRefId) ?? referee?.full_name ?? null
    : null;
  const firstAstName = firstAstId ? officialsProfileMap.get(firstAstId) ?? null : null;
  const secondAstName = secondAstId ? officialsProfileMap.get(secondAstId) ?? null : null;
  const fourthOffName = fourthOffId ? officialsProfileMap.get(fourthOffId) ?? null : null;

  const homeTeam = teams.find((t) => t.id === match.home_team_id) ?? { id: match.home_team_id, name: "Equipo Local", slug: "", logo_url: null };
  const awayTeam = teams.find((t) => t.id === match.away_team_id) ?? { id: match.away_team_id, name: "Equipo Visitante", slug: "", logo_url: null };

  const playerIds = [...new Set(registrations.map((r) => r.player_id))];
  let players: Pick<Player, "id" | "full_name" | "preferred_position">[] = [];
  if (playerIds.length > 0) {
    const { data: playersData, error: playersError } = await supabase
      .from("players")
      .select("id, full_name, preferred_position")
      .in("id", playerIds);
    reportError("los jugadores", playersError);
    players = playersData ?? [];
  }

  const playerMap = new Map(players.map((p) => [p.id, p]));

  // Separar plantillas
  const homeRoster = registrations
    .filter((r) => r.team_id === homeTeam.id)
    .map((r) => ({
      ...r,
      player: playerMap.get(r.player_id),
    }))
    .sort((a, b) => (a.jersey_number ?? 999) - (b.jersey_number ?? 999));

  const awayRoster = registrations
    .filter((r) => r.team_id === awayTeam.id)
    .map((r) => ({
      ...r,
      player: playerMap.get(r.player_id),
    }))
    .sort((a, b) => (a.jersey_number ?? 999) - (b.jersey_number ?? 999));

  // Mapa de eventos por jugador
  const playerGoalsMap = new Map<string, number>();
  const playerYellowMap = new Map<string, number>();
  const playerRedMap = new Map<string, number>();

  for (const e of events) {
    if (!e.player_id) continue;
    if (e.event_type === "goal" || e.event_type === "penalty_goal") {
      playerGoalsMap.set(e.player_id, (playerGoalsMap.get(e.player_id) ?? 0) + 1);
    } else if (e.event_type === "yellow_card") {
      playerYellowMap.set(e.player_id, (playerYellowMap.get(e.player_id) ?? 0) + 1);
    } else if (e.event_type === "red_card") {
      playerRedMap.set(e.player_id, (playerRedMap.get(e.player_id) ?? 0) + 1);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-6 px-4 sm:px-6 print:p-0 print:bg-white text-gray-900">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Barra de Navegación y Botón de Imprimir (Ocultos al imprimir) */}
        <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
          <TextLink
            href={`/dashboard/leagues/${league.slug}/matches/${match.id}`}
            className="min-h-11"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden /> Volver al detalle del partido
          </TextLink>
          <PrintCedulaButton />
        </div>

        {/* Sin print:hidden: una hoja incompleta también debe decirlo en papel. */}
        {loadFailed ? (
          <LoadErrorNotice
            title="La cédula está incompleta"
            description="No se pudieron cargar todos los datos. Recarga la página antes de imprimir."
          />
        ) : null}

        {/* Cédula Formato Físico / Hoja de Partido */}
        <div className="bg-white border border-gray-300 rounded-xl shadow-xs print:shadow-none print:border-black p-4 sm:p-8 space-y-6">
          {/* Encabezado Oficial */}
          <div className="flex items-center justify-between border-b-2 border-gray-800 pb-4">
            <div className="flex items-center gap-4">
              <div className="h-14 w-14 overflow-hidden rounded-full border border-gray-200 shrink-0">
                {/* `eager`: la hoja se imprime, el logo no puede quedar pendiente. */}
                <FallbackImage
                  src={league.logo_url}
                  alt={league.name}
                  width={56}
                  height={56}
                  loading="eager"
                  className="h-full w-full object-cover"
                  fallback={
                    <span aria-hidden className="flex h-full w-full items-center justify-center text-lg font-semibold text-gray-500">
                      {league.name.charAt(0).toUpperCase()}
                    </span>
                  }
                />
              </div>
              <div>
                <h1 className="text-xl sm:text-2xl font-semibold text-gray-900">
                  {league.name}
                </h1>
                <p className="text-xs sm:text-sm text-gray-500">
                  Cédula oficial arbitral y acta de encuentro
                </p>
                {league.city && (
                  <p className="text-xs text-gray-600">
                    {league.city} {league.region ? `• ${league.region}` : ""}
                  </p>
                )}
              </div>
            </div>

            <div className="text-right">
              <span className="inline-block border border-gray-800 px-2 py-1 text-xs font-mono font-medium">
                Folio: #{match.id.slice(0, 8).toUpperCase()}
              </span>
              <p className="text-xs text-gray-500 mt-1">
                {MATCH_STATUS_LABELS[match.status]}
              </p>
            </div>
          </div>

          {/* Ficha Técnica del Partido */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-gray-50 p-4 rounded-lg border border-gray-200 text-xs">
            <div>
              <span className="font-medium text-gray-600 block text-xs print:text-[10px]">Temporada</span>
              <span className="font-medium text-gray-800">{season?.name ?? "No asignada"}</span>
            </div>
            <div>
              <span className="font-medium text-gray-600 block text-xs print:text-[10px]">Jornada / fase</span>
              <span className="font-medium text-gray-800">{match.round_name || "Partido regular"}</span>
            </div>
            <div>
              <span className="font-medium text-gray-600 block text-xs print:text-[10px]">Fecha y hora</span>
              <span className="font-medium tabular-nums text-gray-800">{formatDateTime(match.scheduled_at)}</span>
            </div>
            <div>
              <span className="font-medium text-gray-600 block text-xs print:text-[10px]">Cancha / sede</span>
              <span className="font-medium text-gray-800">{venue?.name ?? "Por definir"}</span>
            </div>
            <div className="col-span-2 sm:col-span-4 border-t border-gray-200 pt-2 space-y-1">
              <span className="font-medium text-gray-600 text-xs print:text-[10px]">Cuerpo arbitral</span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div>
                  <span className="text-xs text-gray-600 block print:text-[10px]">Central:</span>
                  <span className="font-medium text-gray-900">{headRefName ?? "Sin asignar"}</span>
                </div>
                <div>
                  <span className="text-xs text-gray-600 block print:text-[10px]">Primer asistente:</span>
                  <span className="font-medium text-gray-900">{firstAstName ?? "Sin asignar"}</span>
                </div>
                <div>
                  <span className="text-xs text-gray-600 block print:text-[10px]">Segundo asistente:</span>
                  <span className="font-medium text-gray-900">{secondAstName ?? "Sin asignar"}</span>
                </div>
                <div>
                  <span className="text-xs text-gray-600 block print:text-[10px]">Cuarto oficial:</span>
                  <span className="font-medium text-gray-900">{fourthOffName ?? "Sin asignar"}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Marcador Principal */}
          <div className="grid grid-cols-2 items-start gap-y-2 py-3 bg-emerald-50/60 rounded-xl border border-emerald-200 text-center sm:flex sm:items-center sm:justify-around">
            <div className="min-w-0 flex-1 px-1 sm:px-2">
              <span className="text-xs font-medium text-gray-600 block">Local</span>
              <h2 className="break-words hyphens-auto text-sm sm:text-xl font-semibold text-gray-900">{homeTeam.name}</h2>
            </div>
            <div className="order-last col-span-2 px-4 sm:order-none">
              <CedulaScore
                status={match.status}
                homeScore={match.home_score}
                awayScore={match.away_score}
                homePenaltyScore={match.home_penalty_score}
                awayPenaltyScore={match.away_penalty_score}
              />
            </div>
            <div className="min-w-0 flex-1 px-1 sm:px-2">
              <span className="text-xs font-medium text-gray-600 block">Visitante</span>
              <h2 className="break-words hyphens-auto text-sm sm:text-xl font-semibold text-gray-900">{awayTeam.name}</h2>
            </div>
          </div>

          {/* Modo Cancha Móvil para Árbitro */}
          <MobileCedulaTabs
            homeTeamName={homeTeam.name}
            awayTeamName={awayTeam.name}
            homeRoster={homeRoster}
            awayRoster={awayRoster}
            playerGoals={Object.fromEntries(playerGoalsMap)}
            playerYellows={Object.fromEntries(playerYellowMap)}
            playerReds={Object.fromEntries(playerRedMap)}
            leagueSlug={league.slug}
            matchId={match.id}
          />

          {/* Plantillas de Juego Físicas (Lado a Lado solo en md+ o al imprimir) */}
          <div className="hidden md:grid md:grid-cols-2 gap-4 print:grid print:grid-cols-2">
            {/* Plantilla Local */}
            <div className="border border-gray-300 rounded-lg overflow-hidden">
              <div className="bg-gray-100 px-3 py-1.5 font-medium text-xs tabular-nums border-b border-gray-300 flex justify-between gap-2">
                <span>{homeTeam.name} (Local)</span>
                <span>{homeRoster.length} jug.</span>
              </div>
              <table className="min-w-full divide-y divide-gray-200 text-xs tabular-nums print:text-[11px] print:leading-normal">
                <thead className="bg-gray-50 text-gray-600 [&_th]:font-medium">
                  <tr>
                    <th className="px-2 py-1 text-center w-8">#</th>
                    <th className="px-2 py-1 text-left">Jugador</th>
                    <th className="px-1 py-1 text-center w-6" title="Goles">G</th>
                    <th className="px-1 py-1 text-center w-6" title="Tarjeta amarilla">TA</th>
                    <th className="px-1 py-1 text-center w-6" title="Tarjeta roja">TR</th>
                    <th className="px-2 py-1 text-center w-16">Firma</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {homeRoster.map((item) => {
                    const goals = playerGoalsMap.get(item.player_id) ?? 0;
                    const yellows = playerYellowMap.get(item.player_id) ?? 0;
                    const reds = playerRedMap.get(item.player_id) ?? 0;

                    return (
                      <tr key={item.id} className="h-6">
                        <td className="px-2 py-0.5 text-center font-medium text-gray-700">
                          {item.jersey_number ?? "-"}
                        </td>
                        <td className="px-2 py-0.5 truncate font-medium text-gray-900">
                          {item.player?.full_name ?? "Sin nombre"}
                        </td>
                        <td className="px-1 py-0.5 text-center font-medium text-emerald-700">
                          {goals > 0 ? goals : ""}
                        </td>
                        <td className="px-1 py-0.5 text-center font-medium text-amber-700">
                          {yellows > 0 ? yellows : ""}
                        </td>
                        <td className="px-1 py-0.5 text-center font-medium text-rose-600">
                          {reds > 0 ? reds : ""}
                        </td>
                        <td className="px-2 py-0.5 border-l border-gray-200"></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Plantilla Visitante */}
            <div className="border border-gray-300 rounded-lg overflow-hidden">
              <div className="bg-gray-100 px-3 py-1.5 font-medium text-xs tabular-nums border-b border-gray-300 flex justify-between gap-2">
                <span>{awayTeam.name} (Visitante)</span>
                <span>{awayRoster.length} jug.</span>
              </div>
              <table className="min-w-full divide-y divide-gray-200 text-xs tabular-nums print:text-[11px] print:leading-normal">
                <thead className="bg-gray-50 text-gray-600 [&_th]:font-medium">
                  <tr>
                    <th className="px-2 py-1 text-center w-8">#</th>
                    <th className="px-2 py-1 text-left">Jugador</th>
                    <th className="px-1 py-1 text-center w-6" title="Goles">G</th>
                    <th className="px-1 py-1 text-center w-6" title="Tarjeta amarilla">TA</th>
                    <th className="px-1 py-1 text-center w-6" title="Tarjeta roja">TR</th>
                    <th className="px-2 py-1 text-center w-16">Firma</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {awayRoster.map((item) => {
                    const goals = playerGoalsMap.get(item.player_id) ?? 0;
                    const yellows = playerYellowMap.get(item.player_id) ?? 0;
                    const reds = playerRedMap.get(item.player_id) ?? 0;

                    return (
                      <tr key={item.id} className="h-6">
                        <td className="px-2 py-0.5 text-center font-medium text-gray-700">
                          {item.jersey_number ?? "-"}
                        </td>
                        <td className="px-2 py-0.5 truncate font-medium text-gray-900">
                          {item.player?.full_name ?? "Sin nombre"}
                        </td>
                        <td className="px-1 py-0.5 text-center font-medium text-emerald-700">
                          {goals > 0 ? goals : ""}
                        </td>
                        <td className="px-1 py-0.5 text-center font-medium text-amber-700">
                          {yellows > 0 ? yellows : ""}
                        </td>
                        <td className="px-1 py-0.5 text-center font-medium text-rose-600">
                          {reds > 0 ? reds : ""}
                        </td>
                        <td className="px-2 py-0.5 border-l border-gray-200"></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Resumen de Incidencias Registradas */}
          {events.length > 0 && (
            <div className="border border-gray-300 rounded-lg p-3 text-xs">
              <span className="font-medium text-gray-700 block text-xs mb-1 print:text-[10px]">
                Incidencias registradas en sistema
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {events.map((e) => (
                  <div key={e.id} className="text-xs text-gray-700 print:text-[11px]">
                    <span className="font-medium tabular-nums text-gray-500">{e.minute}&apos;</span> - {getMatchEventTypeLabel(e.event_type)} ({playerMap.get(e.player_id ?? "")?.full_name ?? "Sin jugador"})
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Observaciones Arbitrales Manuscritas */}
          <div className="border border-gray-300 rounded-lg p-3 space-y-1">
            <span className="font-medium text-gray-700 block text-xs print:text-[10px] print:leading-normal">
              Observaciones e informe arbitral:
            </span>
            <div className="h-14 border-b border-dashed border-gray-300"></div>
          </div>

          {/* Sección de Firmas Formales y Digitales */}
          <CedulaSignaturesSection
            headRefName={headRefName}
            firstAstName={firstAstName}
            secondAstName={secondAstName}
            fourthOffName={fourthOffName}
            homeTeamName={homeTeam.name}
            awayTeamName={awayTeam.name}
            matchId={match.id}
          />
        </div>
      </div>
    </div>
  );
}
