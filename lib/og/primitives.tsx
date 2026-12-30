/* eslint-disable @next/next/no-img-element, jsx-a11y/alt-text -- Satori solo entiende <img>. */
import type { CSSProperties, ReactNode } from "react";
import { MATCH_STATUS_LABELS } from "@/lib/labels/status-labels";
import type { MatchStatus } from "@/types/database";
import { OG_BRAND_MARK_DATA_URI } from "./brand-mark";
import { OG_COLORS, OG_FONTS, OG_SAFE_ZONE, OG_SIZE, truncateText } from "./tokens";

/*
 * Reglas de Satori: todo contenedor con varios hijos necesita display:flex, no
 * hay CSS grid y un texto interpolado debe ser una sola cadena. Sin degradados
 * ni sombras: disparan el peso del PNG (límite de WhatsApp: 300 KB).
 */

const FRAME_INSET = 36;
const CORNER = 36;

const chalk = `2px solid ${OG_COLORS.line}`;

function ChalkFrame() {
  const corner: CSSProperties = {
    position: "absolute",
    display: "flex",
    width: CORNER,
    height: CORNER,
  };
  const arc = `2px solid ${OG_COLORS.lineStrong}`;
  const halfway = (top: number) => (
    <div
      style={{
        position: "absolute",
        display: "flex",
        left: FRAME_INSET,
        top: top - 1,
        width: OG_SIZE.width - FRAME_INSET * 2,
        height: 2,
        backgroundColor: OG_COLORS.line,
      }}
    />
  );

  return (
    <div
      style={{
        position: "absolute",
        display: "flex",
        top: 0,
        left: 0,
        width: OG_SIZE.width,
        height: OG_SIZE.height,
      }}
    >
      <div
        style={{
          position: "absolute",
          display: "flex",
          top: FRAME_INSET,
          left: FRAME_INSET,
          width: OG_SIZE.width - FRAME_INSET * 2,
          height: OG_SIZE.height - FRAME_INSET * 2,
          border: chalk,
        }}
      />
      {halfway(OG_SAFE_ZONE.center.y)}
      {halfway(OG_SAFE_ZONE.bottom.y)}
      {/* Arcos de tiro de esquina */}
      <div
        style={{
          ...corner,
          top: FRAME_INSET,
          left: FRAME_INSET,
          borderRight: arc,
          borderBottom: arc,
          borderBottomRightRadius: CORNER,
        }}
      />
      <div
        style={{
          ...corner,
          top: FRAME_INSET,
          right: FRAME_INSET,
          borderLeft: arc,
          borderBottom: arc,
          borderBottomLeftRadius: CORNER,
        }}
      />
      <div
        style={{
          ...corner,
          bottom: FRAME_INSET,
          left: FRAME_INSET,
          borderRight: arc,
          borderTop: arc,
          borderTopRightRadius: CORNER,
        }}
      />
      <div
        style={{
          ...corner,
          bottom: FRAME_INSET,
          right: FRAME_INSET,
          borderLeft: arc,
          borderTop: arc,
          borderTopLeftRadius: CORNER,
        }}
      />
    </div>
  );
}

function Slot({
  height,
  paddingY = 0,
  children,
}: {
  height: number;
  paddingY?: number;
  children?: ReactNode;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        width: OG_SIZE.width,
        height,
        padding: `${paddingY}px ${OG_SAFE_ZONE.center.paddingX}px`,
        overflow: "hidden",
      }}
    >
      {children}
    </div>
  );
}

/** Lienzo 1080×1080: franja superior, zona segura central y franja inferior. */
export function OgCanvas({
  top,
  center,
  bottom,
}: {
  top?: ReactNode;
  center: ReactNode;
  bottom?: ReactNode;
}) {
  return (
    <div
      style={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        width: OG_SIZE.width,
        height: OG_SIZE.height,
        backgroundColor: OG_COLORS.deep,
        color: OG_COLORS.ink,
        fontFamily: OG_FONTS.body,
        fontWeight: 500,
      }}
    >
      <ChalkFrame />
      <Slot height={OG_SAFE_ZONE.top.height}>{top}</Slot>
      <Slot
        height={OG_SAFE_ZONE.center.height}
        paddingY={OG_SAFE_ZONE.center.paddingY}
      >
        {center}
      </Slot>
      <Slot height={OG_SAFE_ZONE.bottom.height}>{bottom}</Slot>
    </div>
  );
}

function initials(name: string): string {
  const words = name.match(/[\p{L}\p{N}]+/gu) ?? [];
  if (words.length === 0) return "?";
  const letters =
    words.length === 1
      ? Array.from(words[0]).slice(0, 2)
      : words.slice(0, 2).map((word) => Array.from(word)[0]);
  return letters.join("").toUpperCase();
}

/** Escudo o foto en placa; sin imagen, iniciales sobre placa oscura. */
export function OgCrest({
  dataUri,
  name,
  size = 160,
  accent = OG_COLORS.ink,
}: {
  dataUri?: string | null;
  name: string;
  size?: number;
  /** Color de las iniciales; pásalo ya validado con resolveSafeAccentColor. */
  accent?: string;
}) {
  const inner = Math.round(size * 0.78);
  return (
    <div
      style={{
        display: "flex",
        flexShrink: 0,
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.18),
        border: `2px solid ${OG_COLORS.lineStrong}`,
        // Placa clara: los escudos de trazo oscuro siguen legibles.
        backgroundColor: dataUri ? "#f6f4ef" : OG_COLORS.raised,
      }}
    >
      {dataUri ? (
        <img
          src={dataUri}
          width={inner}
          height={inner}
          style={{ objectFit: "contain" }}
        />
      ) : (
        <div
          style={{
            display: "flex",
            fontFamily: OG_FONTS.display,
            fontWeight: 800,
            fontSize: Math.round(size * 0.38),
            color: accent,
          }}
        >
          {initials(name)}
        </div>
      )}
    </div>
  );
}

function Pill({ label, color }: { label: string; color: string }) {
  return (
    <div
      style={{
        display: "flex",
        flexShrink: 0,
        alignItems: "center",
        height: 56,
        padding: "0 24px",
        borderRadius: 28,
        border: `2px solid ${color}`,
        backgroundColor: OG_COLORS.card,
        color,
        fontSize: 26,
        fontWeight: 700,
      }}
    >
      {label}
    </div>
  );
}

/**
 * Encabezado: sin `name` muestra la marca FutPro; con `name`, la liga y su
 * escudo. `badge` es la píldora de sección.
 */
export function OgHeader({
  name,
  logoDataUri,
  subtitle,
  badge,
  badgeColor = OG_COLORS.soft,
}: {
  name?: string;
  logoDataUri?: string | null;
  subtitle?: string;
  badge?: string;
  badgeColor?: string;
}) {
  const nameLimit = badge ? 24 : 34;
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        width: "100%",
      }}
    >
      <div style={{ display: "flex", alignItems: "center" }}>
        {name ? (
          <OgCrest dataUri={logoDataUri} name={name} size={88} />
        ) : (
          <img src={OG_BRAND_MARK_DATA_URI} width={80} height={80} />
        )}
        <div style={{ display: "flex", flexDirection: "column", marginLeft: 24 }}>
          <div
            style={{
              display: "flex",
              fontFamily: OG_FONTS.display,
              fontWeight: 700,
              fontSize: 40,
            }}
          >
            {name ? truncateText(name, nameLimit) : "FutPro Manager"}
          </div>
          {subtitle ? (
            <div style={{ display: "flex", fontSize: 26, color: OG_COLORS.soft }}>
              {truncateText(subtitle, 40)}
            </div>
          ) : null}
        </div>
      </div>
      {badge ? <Pill label={truncateText(badge, 22)} color={badgeColor} /> : null}
    </div>
  );
}

export function OgFooter({
  meta,
  site = "futpro.ks7k.dev",
}: {
  meta?: string;
  site?: string;
}) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        width: "100%",
        fontSize: 28,
      }}
    >
      <div style={{ display: "flex", color: OG_COLORS.soft }}>
        {meta ? truncateText(meta, 42) : ""}
      </div>
      <div style={{ display: "flex", alignItems: "center" }}>
        <div
          style={{
            display: "flex",
            width: 14,
            height: 14,
            borderRadius: 7,
            marginRight: 14,
            backgroundColor: OG_COLORS.accent,
          }}
        />
        <div style={{ display: "flex", fontWeight: 700 }}>{site}</div>
      </div>
    </div>
  );
}

const STATUS_COLORS: Record<MatchStatus, string> = {
  scheduled: OG_COLORS.warn,
  in_progress: OG_COLORS.bad,
  completed: OG_COLORS.accent,
  postponed: OG_COLORS.soft,
  cancelled: OG_COLORS.muted,
};

export function OgStatusBadge({ status }: { status: MatchStatus }) {
  return <Pill label={MATCH_STATUS_LABELS[status]} color={STATUS_COLORS[status]} />;
}

/**
 * Cifra con etiqueta. Se reparte el ancho con sus hermanas; el separador entre
 * píldoras lo pone el contenedor (marginLeft).
 */
export function OgMetricPill({
  value,
  label,
  accent = OG_COLORS.ink,
  style,
}: {
  value: string | number;
  label: string;
  accent?: string;
  style?: CSSProperties;
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        flex: 1,
        padding: "20px 24px",
        borderRadius: 20,
        border: `2px solid ${OG_COLORS.line}`,
        backgroundColor: OG_COLORS.card,
        ...style,
      }}
    >
      <div
        style={{
          display: "flex",
          fontFamily: OG_FONTS.display,
          fontWeight: 800,
          fontSize: 52,
          lineHeight: 1.1,
          color: accent,
        }}
      >
        {truncateText(String(value), 9)}
      </div>
      <div style={{ display: "flex", fontSize: 24, color: OG_COLORS.soft }}>
        {truncateText(label, 18)}
      </div>
    </div>
  );
}
