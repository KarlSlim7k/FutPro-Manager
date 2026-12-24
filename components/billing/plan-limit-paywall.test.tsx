import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { getPlanLimits } from "@/lib/billing/plan-limits";
import { PlanLimitPaywall } from "./plan-limit-paywall";

const render = (slug: string) =>
  renderToStaticMarkup(
    <PlanLimitPaywall
      item="otro torneo"
      check={{ allowed: false, currentCount: 1, maxAllowed: 1, planName: getPlanLimits(slug).name, message: "Tope." }}
    />
  );

describe("PlanLimitPaywall", () => {
  it("offers the Pro plan with a way to request it", () => {
    const html = render("gratis");
    expect(html).toContain("Para otro torneo necesitas el Plan Pro");
    expect(html).toContain("Hasta 5 torneos");
    expect(html).toContain('href="/contacto"');
  });

  it("does not offer Pro to a league that already has it", () => {
    const html = render("pro");
    expect(html).toContain("un plan más grande");
    expect(html).not.toContain("Plan Pro");
  });
});
