import { describe, expect, it } from "vitest";
import { definePlugin } from "../src/index.js";

describe("definePlugin", () => {
  it("returns the plugin object unchanged", () => {
    const plugin = definePlugin({
      name: "test-plugin",
    });
    expect(plugin.name).toBe("test-plugin");
  });

  it("accepts commands", () => {
    const plugin = definePlugin({
      name: "test",
      commands: {
        "test cmd": {
          handler: async () => {},
          description: "A test command",
        },
      },
    });
    expect(plugin.commands).toBeDefined();
    expect(plugin.commands!["test cmd"].description).toBe("A test command");
  });

  it("accepts gateway app config", () => {
    const plugin = definePlugin({
      name: "test",
      gateway: {
        name: "my-app",
        command: "node",
        args: ["server.js"],
        readyPattern: /listening/i,
      },
    });
    expect(plugin.gateway).toBeDefined();
  });

  it("accepts gateway as array", () => {
    const plugin = definePlugin({
      name: "test",
      gateway: [
        { name: "a", command: "node", args: ["a.js"], readyPattern: /ready/ },
        { name: "b", command: "node", args: ["b.js"], readyPattern: /ready/ },
      ],
    });
    expect(Array.isArray(plugin.gateway)).toBe(true);
  });

  it("accepts hooks", () => {
    const plugin = definePlugin({
      name: "test",
      hooks: {
        "post-switch": async () => {},
        "post-merge": async () => {},
      },
    });
    expect(plugin.hooks!["post-switch"]).toBeDefined();
  });
});
