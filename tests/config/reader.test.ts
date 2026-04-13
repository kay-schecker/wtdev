import { describe, expect, it, vi, beforeEach } from "vitest";
import { readProjectConfig, readUserConfig, mergeConfigs } from "../../src/config/reader.js";
import { defaultConfig, type ParsedConfig } from "../../src/config/schema.js";
import * as fs from "node:fs";

vi.mock("node:fs", () => ({
  existsSync: vi.fn(),
  readFileSync: vi.fn(),
}));

describe("readProjectConfig", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns default config when no file exists", () => {
    vi.mocked(fs.existsSync).mockReturnValue(false);
    const config = readProjectConfig("/project");
    expect(config.gateway.builtins.diffity).toBe(true);
  });

  it("reads and parses .config/wtdev.toml", () => {
    vi.mocked(fs.existsSync).mockReturnValue(true);
    vi.mocked(fs.readFileSync).mockReturnValue(`
[gateway]
apps = ".config/gateway.mjs"

[tmux]
layout = "minimal"
`);
    const config = readProjectConfig("/project");
    expect(config.gateway.apps).toBe(".config/gateway.mjs");
    expect(config.tmux?.layout).toBe("minimal");
  });
});

describe("mergeConfigs", () => {
  it("project overrides user config", () => {
    const user: ParsedConfig = {
      ...defaultConfig(),
      tmux: { layout: "full" },
    };
    const project: ParsedConfig = {
      ...defaultConfig(),
      tmux: { layout: "minimal" },
    };
    const merged = mergeConfigs(user, project);
    expect(merged.tmux?.layout).toBe("minimal");
  });

  it("user tmux carries through when project has no tmux", () => {
    const user: ParsedConfig = {
      ...defaultConfig(),
      tmux: { layout: "full" },
    };
    const project = defaultConfig();
    const merged = mergeConfigs(user, project);
    expect(merged.tmux?.layout).toBe("full");
  });
});
