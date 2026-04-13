import { describe, expect, it } from "vitest";
import { buildSessionScript } from "../../src/tmux/session.js";

describe("buildSessionScript", () => {
  it("generates tmux commands for worktrees", () => {
    const script = buildSessionScript({
      sessionName: "dev",
      worktrees: [
        { repo: "platform", branch: "billing", path: "/p/.worktrees/billing" },
        { repo: "web", branch: "main", path: "/p/web" },
      ],
      layout: "full",
      devCommand: "npm run dev",
    });
    expect(script).toContain("tmux new-session");
    expect(script).toContain("platform:billing");
    expect(script).toContain("web:main");
    expect(script).toContain("tmux attach");
  });
  it("reattaches if session exists", () => {
    const script = buildSessionScript({
      sessionName: "dev",
      worktrees: [],
      layout: "full",
    });
    expect(script).toContain("tmux has-session");
    expect(script).toContain("tmux attach");
  });
});
