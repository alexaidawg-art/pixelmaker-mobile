import { describe, expect, it } from "vitest";
import { exportFileName, exportGameHtml, htmlIsSelfContained } from "../src/engine/exportHtml";
import { createSkyHopper } from "../src/templates/skyHopper";

describe("HTML5 exporter", () => {
  it("builds a self-contained HTML file with embedded project data", () => {
    const project = createSkyHopper();
    const html = exportGameHtml(project);
    expect(htmlIsSelfContained(html)).toBe(true);
    expect(html).toContain(project.name);
    expect(html).toContain("const PROJECT =");
    expect(html).toContain(project.sprites[0].id);
    expect(html).toContain("createGameRuntime");
    expect(html).not.toMatch(/https?:\/\//i);
    expect(html).not.toMatch(/<script[^>]+src=/i);
    expect(exportFileName(project)).toBe("sky-hopper.html");
  });
});
