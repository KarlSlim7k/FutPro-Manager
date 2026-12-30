import { describe, expect, it } from "vitest";
import {
  OG_COLORS,
  OG_SAFE_ZONE,
  OG_SIZE,
  contrastRatio,
  resolveSafeAccentColor,
  truncateText,
} from "./tokens";

describe("retícula 1:1", () => {
  it("las tres franjas cubren el lienzo sin huecos", () => {
    const { top, center, bottom } = OG_SAFE_ZONE;
    expect(OG_SIZE).toEqual({ width: 1080, height: 1080 });
    expect(top.y + top.height).toBe(center.y);
    expect(center.y + center.height).toBe(bottom.y);
    expect(bottom.y + bottom.height).toBe(OG_SIZE.height);
  });

  it("el contenido central sobrevive un recorte 1.91:1", () => {
    const cropMargin = (OG_SIZE.height - OG_SIZE.width / 1.91) / 2;
    const { y, paddingY } = OG_SAFE_ZONE.center;
    expect(y + paddingY).toBeGreaterThanOrEqual(cropMargin);
  });
});

describe("resolveSafeAccentColor", () => {
  it("conserva un color legible sobre el fondo", () => {
    expect(resolveSafeAccentColor("#E0B252")).toBe("#e0b252");
    expect(resolveSafeAccentColor("ffffff")).toBe("#ffffff");
    expect(resolveSafeAccentColor("#fff")).toBe("#ffffff");
  });

  it("cae al acento si el color no alcanza 4.5:1", () => {
    for (const dark of ["#000000", "#12110f", "#1e3a8a", "#7f1d1d"]) {
      expect(contrastRatio(dark, OG_COLORS.deep)).toBeLessThan(4.5);
      expect(resolveSafeAccentColor(dark)).toBe(OG_COLORS.accent);
    }
  });

  it("cae al respaldo con valores vacíos o inválidos", () => {
    for (const value of [null, undefined, "", "red", "#12345", "#gggggg"]) {
      expect(resolveSafeAccentColor(value)).toBe(OG_COLORS.accent);
    }
    expect(resolveSafeAccentColor("nope", OG_COLORS.ink)).toBe(OG_COLORS.ink);
  });

  it("el acento por defecto cumple AA", () => {
    expect(contrastRatio(OG_COLORS.accent, OG_COLORS.deep)).toBeGreaterThanOrEqual(4.5);
  });
});

describe("truncateText", () => {
  it("no toca textos que caben y colapsa espacios", () => {
    expect(truncateText("  Águilas \n FC ", 20)).toBe("Águilas FC");
    expect(truncateText("abcde", 5)).toBe("abcde");
  });

  it("recorta incluyendo la elipsis", () => {
    expect(truncateText("Deportivo San Antonio", 12)).toBe("Deportivo S…");
    expect(truncateText("Real Perote Unido", 6)).toBe("Real…");
    expect(truncateText("abc", 0)).toBe("");
  });

  it("no parte emojis", () => {
    expect(truncateText("⚽🏆🥅🧤👟", 3)).toBe("⚽🏆…");
  });
});
