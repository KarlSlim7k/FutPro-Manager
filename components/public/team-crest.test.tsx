import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TeamCrest } from "./team-crest";

describe("TeamCrest", () => {
  it("sin logo usa la inicial sobre superficie oscura, no una imagen clara", () => {
    const html = renderToStaticMarkup(<TeamCrest name="pumas" />);
    expect(html).toContain(">P<");
    expect(html).toContain("bg-pub-raised");
    expect(html).not.toContain("<img");
    expect(html).not.toContain("team-placeholder");
  });

  it("con logo lo muestra como imagen decorativa", () => {
    const html = renderToStaticMarkup(<TeamCrest name="Pumas" logoUrl="https://x/y.png" />);
    expect(html).toContain('src="https://x/y.png"');
    expect(html).toContain('alt=""');
  });
});
