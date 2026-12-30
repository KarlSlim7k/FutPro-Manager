import { OgCanvas, OgFooter, OgHeader } from "@/lib/og/primitives";
import { renderOgCard } from "@/lib/og/render-og";
import { OG_COLORS, OG_FONTS } from "@/lib/og/tokens";
import { createPublicClient } from "@/lib/supabase/public";

export const runtime = "nodejs";
export const revalidate = 300;
export const alt = "Explorar ligas y torneos en FutPro Manager";
export const size = { width: 1080, height: 1080 };
export const contentType = "image/png";

/** Mismo filtro que la página /explorar. `null` si no se puede consultar. */
async function countPublicLeagues(): Promise<number | null> {
  try {
    const { count, error } = await createPublicClient()
      .from("leagues")
      .select("id", { count: "exact", head: true })
      .eq("is_public", true)
      .eq("status", "active")
      .abortSignal(AbortSignal.timeout(3000));
    if (error) throw error;
    return count;
  } catch (error) {
    console.error("[og/explore] Unable to count leagues", error);
    return null;
  }
}

export default async function Image() {
  const count = await countPublicLeagues();

  return renderOgCard(
    <OgCanvas
      top={<OgHeader badge="Explorar" />}
      center={
        <div style={{ display: "flex", flexDirection: "column" }}>
          {count ? (
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div
                style={{
                  display: "flex",
                  fontFamily: OG_FONTS.display,
                  fontWeight: 800,
                  fontSize: 220,
                  lineHeight: 1,
                  color: OG_COLORS.accent,
                }}
              >
                {String(count)}
              </div>
              <div
                style={{
                  display: "flex",
                  marginBottom: 40,
                  fontSize: 40,
                  fontWeight: 700,
                  color: OG_COLORS.soft,
                }}
              >
                {count === 1 ? "liga pública activa" : "ligas públicas activas"}
              </div>
            </div>
          ) : null}
          <div
            style={{
              display: "flex",
              fontFamily: OG_FONTS.display,
              fontWeight: 800,
              fontSize: count ? 68 : 104,
              lineHeight: 1.08,
              letterSpacing: -1,
            }}
          >
            Encuentra tu liga y consulta su tabla
          </div>
        </div>
      }
      bottom={<OgFooter meta="Resultados sin registrarte" />}
    />,
    { cacheSeconds: 300 }
  );
}
