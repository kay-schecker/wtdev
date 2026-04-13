import { describe, expect, it, vi } from "vitest";
import { runChecks } from "../../../src/cli/commands/doctor.js";

vi.mock("node:child_process", () => ({
  execSync: vi.fn((cmd: string) => {
    if (cmd === "wt --version") return "worktrunk 0.33.0";
    if (cmd === "tmux -V") return "tmux 3.4";
    throw new Error("not found");
  }),
}));

vi.mock("node:fs", () => ({
  existsSync: vi.fn((path: unknown) => String(path).endsWith("wtdev.toml")),
  readFileSync: vi.fn(() => ""),
}));

describe("runChecks", () => {
  it("returns check results", () => {
    const results = runChecks("/project");
    expect(results.some((r) => r.name === "worktrunk" && r.ok)).toBe(true);
    expect(results.some((r) => r.name === "tmux" && r.ok)).toBe(true);
  });
});
