import { describe, expect, it, vi, beforeEach } from "vitest";
import { detectDevCommand, detectProjectType } from "../../src/config/detect.js";
import * as fs from "node:fs";

vi.mock("node:fs", () => ({
  existsSync: vi.fn(),
  readFileSync: vi.fn(),
}));

describe("detectDevCommand", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns pnpm dev when pnpm-workspace.yaml exists and scripts.dev present", () => {
    vi.mocked(fs.existsSync).mockImplementation((path: unknown) => {
      if (String(path).endsWith("pnpm-workspace.yaml")) return true;
      if (String(path).endsWith("package.json")) return true;
      return false;
    });
    vi.mocked(fs.readFileSync).mockReturnValue(
      JSON.stringify({ scripts: { dev: "vite" } }),
    );
    expect(detectDevCommand("/project")).toBe("pnpm dev");
  });

  it("returns npm run dev when only package.json with scripts.dev", () => {
    vi.mocked(fs.existsSync).mockImplementation((path: unknown) => {
      if (String(path).endsWith("package.json")) return true;
      return false;
    });
    vi.mocked(fs.readFileSync).mockReturnValue(
      JSON.stringify({ scripts: { dev: "vite" } }),
    );
    expect(detectDevCommand("/project")).toBe("npm run dev");
  });

  it("returns make dev when Makefile has dev target", () => {
    vi.mocked(fs.existsSync).mockImplementation((path: unknown) => {
      if (String(path).endsWith("Makefile")) return true;
      return false;
    });
    vi.mocked(fs.readFileSync).mockReturnValue("dev:\n\techo dev");
    expect(detectDevCommand("/project")).toBe("make dev");
  });

  it("returns undefined when nothing detected", () => {
    vi.mocked(fs.existsSync).mockReturnValue(false);
    expect(detectDevCommand("/project")).toBeUndefined();
  });
});

describe("detectProjectType", () => {
  beforeEach(() => vi.clearAllMocks());

  it("detects pnpm monorepo", () => {
    vi.mocked(fs.existsSync).mockImplementation((path: unknown) => {
      if (String(path).endsWith("pnpm-workspace.yaml")) return true;
      if (String(path).endsWith("package.json")) return true;
      return false;
    });
    expect(detectProjectType("/project")).toBe("pnpm-monorepo");
  });

  it("detects npm project", () => {
    vi.mocked(fs.existsSync).mockImplementation((path: unknown) => {
      if (String(path).endsWith("package.json")) return true;
      return false;
    });
    expect(detectProjectType("/project")).toBe("npm");
  });

  it("returns unknown when nothing detected", () => {
    vi.mocked(fs.existsSync).mockReturnValue(false);
    expect(detectProjectType("/project")).toBe("unknown");
  });
});
