import { OgCanvas, OgFooter, OgHeader, OgMetricPill } from "@/lib/og/primitives";
import { renderOgCard } from "@/lib/og/render-og";
import { OG_COLORS, OG_FONTS } from "@/lib/og/tokens";

export const runtime = "nodejs";
export const alt = "FutPro Manager - Administra ligas de fútbol amateur";
export const size = { width: 1080, height: 1080 };
export const contentType = "image/png";

export default async function Image() {
  return renderOgCard(
    <OgCanvas
      top={<OgHeader badge="Fútbol amateur" />}
      center={
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              display: "flex",
              fontFamily: OG_FONTS.display,
              fontWeight: 800,
              fontSize: 84,
              lineHeight: 1.08,
              letterSpacing: -1.5,
              textWrap: "balance",
            }}
          >
            La tabla, los partidos y las cédulas de tu liga, al día
          </div>
          <div style={{ display: "flex", marginTop: 56 }}>
            <OgMetricPill value="Tabla" label="Automática" />
            <OgMetricPill
              value="Cédula"
              label="En la cancha"
              style={{ marginLeft: 20 }}
            />
            <OgMetricPill
              value="Goleo"
              label="Y tarjetas"
              accent={OG_COLORS.accent}
              style={{ marginLeft: 20 }}
            />
          </div>
        </div>
      }
      bottom={<OgFooter meta="Gratis durante el lanzamiento" />}
    />
  );
}
