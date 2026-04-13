import { describe, expect, it } from "vitest";
import { buildLayoutCommands } from "../../src/tmux/layout.js";

describe("buildLayoutCommands", () => {
  it("builds full layout", () => {
    const cmds = buildLayoutCommands({
      session: "dev",
      window: "web:main",
      worktreePath: "/p",
      layout: "full",
      devCommand: "npm run dev",
      claudeName: "web:main",
    });
    expect(cmds.some((c) => c.includes("split-window"))).toBe(true);
    expect(cmds.some((c) => c.includes("claude"))).toBe(true);
    expect(cmds.some((c) => c.includes("npm run dev"))).toBe(true);
  });
  it("builds minimal layout", () => {
    const cmds = buildLayoutCommands({
      session: "dev",
      window: "web:main",
      worktreePath: "/p",
      layout: "minimal",
      claudeName: "web:main",
    });
    expect(cmds.filter((c) => c.includes("split-window"))).toHaveLength(1);
  });
});
