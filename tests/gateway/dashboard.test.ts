import { describe, expect, it } from "vitest";
import { generateDashboardHTML } from "../../src/gateway/dashboard.js";

describe("generateDashboardHTML", () => {
  it("generates HTML with app list", () => {
    const html = generateDashboardHTML(
      [
        { name: "portal", port: 3001, status: "ready", url: "http://portal.localhost:8080" },
        { name: "api", port: 3002, status: "starting", url: "http://api.localhost:8080" },
      ],
      8080,
    );
    expect(html).toContain("portal");
    expect(html).toContain("api");
    expect(html).toContain("portal.localhost:8080");
    expect(html).toContain("Dev Gateway");
  });

  it("shows status colors", () => {
    const html = generateDashboardHTML(
      [{ name: "app", port: 3000, status: "crashed", url: "http://app.localhost:8080" }],
      8080,
    );
    expect(html).toContain("#ef4444");
  });
});
