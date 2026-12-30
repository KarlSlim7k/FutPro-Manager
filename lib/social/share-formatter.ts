export interface MatchShareData {
  leagueName: string;
  roundName?: string | null;
  homeTeam: string;
  awayTeam: string;
  homeScore?: number | null;
  awayScore?: number | null;
  status: string;
  date?: string | null;
  url?: string;
}

export interface StandingsShareData {
  leagueName: string;
  seasonName?: string | null;
  topTeams: Array<{ position: number; name: string; points: number }>;
  url?: string;
}

export interface TopScorerShareData {
  leagueName: string;
  leaders: Array<{ position: number; name: string; teamName: string; goals: number }>;
  url?: string;
}

export interface TeamShareData {
  teamName: string;
  leagueName: string;
  url?: string;
}

export interface LeagueShareData {
  leagueName: string;
  location?: string | null;
  seasonName?: string | null;
  url?: string;
}

export interface PlayerShareData {
  playerName: string;
  leagueName: string;
  teamName?: string | null;
  position?: string | null;
  goals?: number | null;
  url?: string;
}

export interface MatchesShareData {
  leagueName: string;
  roundName?: string | null;
  url?: string;
}

export type QuinielaShareData = MatchesShareData;

export function formatMatchShareText(data: MatchShareData): string {
  const isFinished = data.status === "completed";
  const isInProgress = data.status === "in_progress";
  
  let header = `⚽ *${data.leagueName}*`;
  if (isFinished) {
    header += " — ¡Resultado Final!";
  } else if (isInProgress) {
    header += " — ¡En Vivo!";
  } else {
    header += " — Próximo Partido";
  }

  // Un marcador que falta se dice tal cual: nunca "null - null" ni un 0 - 0 inventado.
  const scoreText = !(isFinished || isInProgress)
    ? "vs"
    : typeof data.homeScore === "number" && typeof data.awayScore === "number"
      ? `${data.homeScore} - ${data.awayScore}`
      : "No disponible";

  const matchLine = `🟢 *${data.homeTeam}* ${scoreText} *${data.awayTeam}* 🔴`;
  const meta: string[] = [];
  if (data.roundName) meta.push(data.roundName);
  if (data.date) meta.push(data.date);

  const metaLine = meta.length > 0 ? `📅 ${meta.join(" • ")}` : "";
  const ctaLine = data.url ? `\n👉 Sigue el partido y estadísticas:\n${data.url}` : "";

  return [header, "", matchLine, ...(metaLine ? [metaLine] : []), ...(ctaLine ? [ctaLine] : [])].join("\n");
}

export function formatStandingsShareText(data: StandingsShareData): string {
  const header = `🏆 *Tabla de Posiciones — ${data.leagueName}*`;
  const sub = data.seasonName ? `Temporada: ${data.seasonName}\n` : "";

  const rows = data.topTeams.map((t) => {
    const medal = t.position === 1 ? "🥇" : t.position === 2 ? "🥈" : t.position === 3 ? "🥉" : `${t.position}.`;
    return `${medal} *${t.name}* — ${t.points} pts`;
  });

  const ctaLine = data.url ? `\n👉 Consulta la tabla completa:\n${data.url}` : "";

  return [header, ...(sub ? [sub] : [""]), ...rows, ...(ctaLine ? [ctaLine] : [])].join("\n");
}

export function formatTopScorerShareText(data: TopScorerShareData): string {
  const header = `👟 *Tabla de Goleo — ${data.leagueName}*`;

  const rows = data.leaders.map((p) => {
    const medal = p.position === 1 ? "🥇" : p.position === 2 ? "🥈" : p.position === 3 ? "🥉" : `${p.position}.`;
    return `${medal} *${p.name}* (${p.teamName}) — ${p.goals} goles`;
  });

  const ctaLine = data.url ? `\n👉 Ver tabla de goleadores completa:\n${data.url}` : "";

  return [header, "", ...rows, ...(ctaLine ? [ctaLine] : [])].join("\n");
}

export function formatTeamShareText(data: TeamShareData): string {
  const header = `🛡️ *${data.teamName}* en ${data.leagueName}`;
  const ctaLine = data.url ? `\n👉 Conoce la plantilla, calendario y estadísticas del equipo:\n${data.url}` : "";
  return [header, ...(ctaLine ? [ctaLine] : [])].join("\n");
}

/** Une las líneas con contenido y cierra con el enlace, si lo hay. */
function joinShareLines(lines: Array<string | null>, cta: string, url?: string): string {
  return [...lines, url ? `\n👉 ${cta}:\n${url}` : null].filter(Boolean).join("\n");
}

export function formatLeagueShareText(data: LeagueShareData): string {
  return joinShareLines(
    [
      `🏆 *${data.leagueName}*`,
      data.seasonName ? `Temporada: ${data.seasonName}` : null,
      data.location ? `📍 ${data.location}` : null,
    ],
    "Consulta el calendario, la tabla y los goleadores",
    data.url
  );
}

export function formatPlayerShareText(data: PlayerShareData): string {
  // Con cero goles (o sin dato) no se anuncia la cifra.
  const goals = data.goals && data.goals > 0 ? data.goals : null;
  return joinShareLines(
    [
      `👤 *${data.playerName}*`,
      data.teamName ? `🛡️ ${data.teamName} • ${data.leagueName}` : `🛡️ ${data.leagueName}`,
      data.position ? `Posición: ${data.position}` : null,
      goals ? `⚽ ${goals} ${goals === 1 ? "gol" : "goles"}` : null,
    ],
    "Consulta su ficha y estadísticas",
    data.url
  );
}

export function formatMatchesShareText(data: MatchesShareData): string {
  return joinShareLines(
    [`📅 *Calendario — ${data.leagueName}*`, data.roundName || null],
    "Consulta fechas, horarios y resultados",
    data.url
  );
}

export function formatQuinielaShareText(data: QuinielaShareData): string {
  return joinShareLines(
    [`🔮 *Quiniela de la afición — ${data.leagueName}*`, data.roundName || null],
    "Haz tus pronósticos",
    data.url
  );
}

/** Facebook solo acepta el enlace (absoluto); el texto y la imagen salen de sus metadatos. */
export function buildFacebookShareUrl(url: string): string {
  return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
}

export function buildWhatsAppShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function buildTwitterShareUrl(text: string, url?: string): string {
  const params = new URLSearchParams();
  params.set("text", text);
  if (url) params.set("url", url);
  return `https://twitter.com/intent/tweet?${params.toString()}`;
}
