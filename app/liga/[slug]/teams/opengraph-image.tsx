import { fetchSafeImageDataUri } from "@/lib/og/fetch-image";
import { getOgLeague, getOgTeams } from "@/lib/og/liga-data";
import { ligaEmpty, ligaTop, renderLigaCard } from "@/lib/og/liga-render";
import { OgCanvas, OgCrest, OgFooter } from "@/lib/og/primitives";
import { OG_COLORS, OG_FONTS } from "@/lib/og/tokens";
import { createPublicClient } from "@/lib/supabase/public";

export const runtime = "nodejs";
export const alt = "Clubes participantes en FutPro Manager";
export const size = { width: 1080, height: 1080 };
export const contentType = "image/png";

const MAX_CRESTS = 6;

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  return renderLigaCard("teams", async () => {
    const supabase = createPublicClient();
    const league = await getOgLeague(supabase, slug);
    if (!league) return null;

    const teams = (await getOgTeams(supabase, league.id)).filter(
      (team) => team.status === "active"
    );
    // Los clubes con escudo van primero; dentro de cada grupo, por nombre.
    const shown = [...teams]
      .sort((a, b) => Number(!a.logo_url) - Number(!b.logo_url))
      .slice(0, MAX_CRESTS);
    const rest = teams.length - shown.length;

    const [leagueLogo, ...crests] = await Promise.all([
      fetchSafeImageDataUri(league.logo_url),
      ...shown.map((team) => fetchSafeImageDataUri(team.logo_url)),
    ]);

    return {
      element: (
        <OgCanvas
          top={ligaTop({
            name: league.name,
            logoDataUri: leagueLogo,
            title: "Clubes Participantes",
          })}
          center={
            teams.length === 0 ? (
              ligaEmpty(
                "Clubes por confirmar",
                "La liga aún no publica sus equipos"
              )
            ) : (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    fontFamily: OG_FONTS.display,
                    fontWeight: 800,
                    fontSize: 200,
                    lineHeight: 1,
                    color: OG_COLORS.accent,
                  }}
                >
                  {String(teams.length)}
                </div>
                <div
                  style={{
                    display: "flex",
                    fontSize: 40,
                    fontWeight: 700,
                    color: OG_COLORS.soft,
                  }}
                >
                  {teams.length === 1 ? "club en la liga" : "clubes en la liga"}
                </div>
                <div style={{ display: "flex", marginTop: 48 }}>
                  {shown.map((team, index) => (
                    <div
                      key={team.id}
                      style={{
                        display: "flex",
                        marginLeft: index === 0 ? 0 : 20,
                      }}
                    >
                      <OgCrest
                        dataUri={crests[index]}
                        name={team.name}
                        size={136}
                      />
                    </div>
                  ))}
                </div>
                {rest > 0 ? (
                  <div
                    style={{
                      display: "flex",
                      marginTop: 28,
                      padding: "6px 28px",
                      borderRadius: 999,
                      border: `2px solid ${OG_COLORS.lineStrong}`,
                      fontSize: 30,
                      fontWeight: 700,
                    }}
                  >
                    {`+${rest} más`}
                  </div>
                ) : null}
              </div>
            )
          }
          bottom={<OgFooter meta="Plantillas y estadísticas" />}
        />
      ),
    };
  });
}
