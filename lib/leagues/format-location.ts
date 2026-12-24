interface LeagueLocation {
  city?: string | null;
  state?: string | null;
  region?: string | null;
  country?: string | null;
}

const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();

/**
 * Ubicación en una línea y sin repetir partes. `region` es texto libre y suele
 * traer ya la ciudad y el estado ("Perote, Veracruz").
 */
export function formatLeagueLocation(league: LeagueLocation): string {
  const seen = new Set<string>();
  return [league.city, league.state, league.region, league.country]
    .flatMap((value) => (value ?? "").split(","))
    .map((part) => part.trim())
    .filter((part) => {
      const key = normalize(part);
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .join(", ");
}
