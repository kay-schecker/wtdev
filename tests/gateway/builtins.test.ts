import { describe, expect, it } from "vitest";
import { getBuiltinApps } from "../../src/gateway/builtins.js";

describe("getBuiltinApps", () => {
  it("returns diffity app by default", () => {
    const apps = getBuiltinApps({ diffity: true, "diffity-base": "main" });
    expect(apps).toHaveLength(1);
    expect(apps[0].name).toBe("diff");
    expect(apps[0].args).toContain("--base");
    expect(apps[0].args).toContain("main");
  });

  it("returns empty when diffity disabled", () => {
    const apps = getBuiltinApps({ diffity: false, "diffity-base": "main" });
    expect(apps).toHaveLength(0);
  });

  it("uses custom base branch", () => {
    const apps = getBuiltinApps({ diffity: true, "diffity-base": "develop" });
    expect(apps[0].args).toContain("develop");
  });
});
