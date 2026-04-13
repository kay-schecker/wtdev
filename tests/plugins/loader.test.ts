import { describe, expect, it } from "vitest";
import { resolvePluginPackages } from "../../src/plugins/loader.js";

describe("resolvePluginPackages", () => {
  it("resolves from config", () => {
    expect(
      resolvePluginPackages({ a: "@wtdev/a", b: "wtdev-plugin-b" }),
    ).toEqual([
      { name: "a", packageName: "@wtdev/a" },
      { name: "b", packageName: "wtdev-plugin-b" },
    ]);
  });
  it("empty for no plugins", () => {
    expect(resolvePluginPackages({})).toEqual([]);
  });
});
