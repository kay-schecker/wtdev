import { describe, expect, it } from "vitest";
import { PluginRegistry } from "../../src/plugins/registry.js";
import { definePlugin } from "../../src/index.js";

describe("PluginRegistry", () => {
  it("registers commands", () => {
    const r = new PluginRegistry();
    r.register(
      definePlugin({
        name: "t",
        commands: {
          "t hello": { handler: async () => {}, description: "Hi" },
        },
      }),
    );
    expect(r.getCommand("t hello")).toBeDefined();
  });
  it("collects gateway apps", () => {
    const r = new PluginRegistry();
    r.register(
      definePlugin({
        name: "t",
        gateway: { name: "a", command: "n", args: ["a"], readyPattern: /r/ },
      }),
    );
    expect(r.getGatewayApps()).toHaveLength(1);
  });
  it("collects gateway array", () => {
    const r = new PluginRegistry();
    r.register(
      definePlugin({
        name: "t",
        gateway: [
          { name: "a", command: "n", args: [], readyPattern: /r/ },
          { name: "b", command: "n", args: [], readyPattern: /r/ },
        ],
      }),
    );
    expect(r.getGatewayApps()).toHaveLength(2);
  });
  it("returns undefined for unknown command", () => {
    expect(new PluginRegistry().getCommand("x")).toBeUndefined();
  });
  it("lists all commands", () => {
    const r = new PluginRegistry();
    r.register(
      definePlugin({
        name: "t",
        commands: {
          a: { handler: async () => {}, description: "A" },
          b: { handler: async () => {}, description: "B" },
        },
      }),
    );
    expect(r.listCommands()).toHaveLength(2);
  });
});
