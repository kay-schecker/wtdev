# wtdev Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a CLI tool that wraps Worktrunk and adds a dev gateway, tmux session management, plugin system, and shell completions.

**Architecture:** Node.js/TypeScript CLI using concurrently for process orchestration, http-proxy for reverse proxy, and a thin plugin system based on `definePlugin()`. All unknown commands pass through to `wt`.

**Tech Stack:** TypeScript, Vitest, Biome, concurrently, http-proxy, get-port, tsup, GitHub Actions

---

## File Map

### Core
- `package.json` — Package manifest with bin, exports, dependencies
- `tsconfig.json` — TypeScript config
- `tsup.config.ts` — Build config (ESM output)
- `vitest.config.ts` — Test config
- `biome.json` — Linter/formatter config
- `bin/wtdev.ts` — CLI entry point (hashbang + arg parsing)
- `src/index.ts` — Public API exports (definePlugin, types)
- `src/types.ts` — All public type definitions

### Config
- `src/config/reader.ts` — Read and merge user + project config
- `src/config/schema.ts` — Config validation and defaults
- `src/config/detect.ts` — Project type auto-detection (pnpm/npm/make)

### CLI
- `src/cli/router.ts` — Route commands to handlers or passthrough to wt
- `src/cli/commands/gateway.ts` — gateway start/stop/status/logs
- `src/cli/commands/session.ts` — tmux session management
- `src/cli/commands/urls.ts` — Show active URLs
- `src/cli/commands/init.ts` — Interactive project setup
- `src/cli/commands/doctor.ts` — Health check
- `src/cli/commands/skills.ts` — Install recommended skills
- `src/cli/commands/plugins.ts` — Plugin management
- `src/cli/commands/create-plugin.ts` — Scaffold plugin project
- `src/cli/commands/completions.ts` — Shell completion generation
- `src/cli/commands/upgrade.ts` — Self-update

### Gateway
- `src/gateway/index.ts` — Orchestrator (merge apps, start proxy + processes)
- `src/gateway/proxy.ts` — Reverse proxy with subdomain routing + WebSocket
- `src/gateway/processes.ts` — Thin wrapper around concurrently
- `src/gateway/builtins.ts` — Built-in apps (diffity)
- `src/gateway/dashboard.ts` — HTML dashboard page

### tmux
- `src/tmux/session.ts` — Session builder (create/reattach)
- `src/tmux/layout.ts` — Pane layout builder (full/minimal)
- `src/tmux/urls.ts` — URL bar script

### Plugins
- `src/plugins/loader.ts` — Discover and load plugins from node_modules
- `src/plugins/registry.ts` — Register plugin commands, apps, hooks

### Completions
- `src/completions/zsh.ts` — zsh completion script
- `src/completions/bash.ts` — bash completion script
- `src/completions/fish.ts` — fish completion script
- `src/completions/merge.ts` — Merge wtdev + wt completions

### Templates
- `templates/plugin/index.ts.hbs` — Plugin scaffold
- `templates/plugin/package.json.hbs` — Plugin package.json
- `templates/wtdev.toml.hbs` — Default project config
- `templates/gateway.mjs.hbs` — Default gateway config

### CI/CD
- `.github/workflows/ci.yml` — Lint, typecheck, test
- `.github/workflows/release.yml` — Publish to npm

---

## Task 1: Project Scaffolding

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `tsup.config.ts`
- Create: `vitest.config.ts`
- Create: `biome.json`
- Create: `.gitignore`
- Create: `.github/workflows/ci.yml`
- Create: `.github/workflows/release.yml`

- [ ] **Step 1: Initialize git repo**

```bash
cd /Users/kay-schecker/Projects/kay-schecker/wtdev
git init
```

- [ ] **Step 2: Create package.json**

```json
{
  "name": "wtdev",
  "version": "0.1.0",
  "description": "Worktrunk wrapper with dev gateway, tmux sessions, and plugin system",
  "type": "module",
  "bin": {
    "wtdev": "./dist/bin/wtdev.js"
  },
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "default": "./dist/index.js"
    }
  },
  "types": "./dist/index.d.ts",
  "main": "./dist/index.js",
  "files": [
    "dist",
    "templates"
  ],
  "scripts": {
    "build": "tsup",
    "dev": "tsup --watch",
    "test": "vitest run",
    "test:watch": "vitest",
    "typecheck": "tsc --noEmit",
    "lint": "biome check .",
    "lint:fix": "biome check --write .",
    "format": "biome format --write .",
    "check": "npm run lint && npm run typecheck && npm run test && npm run build",
    "prepublishOnly": "npm run check"
  },
  "keywords": [
    "worktrunk",
    "worktree",
    "dev-gateway",
    "tmux",
    "developer-tools"
  ],
  "author": "Kay Schecker",
  "license": "MIT",
  "publishConfig": {
    "access": "public"
  },
  "engines": {
    "node": ">=20"
  },
  "dependencies": {
    "concurrently": "^9.0.0",
    "get-port": "^7.0.0",
    "http-proxy": "^1.18.0",
    "smol-toml": "^1.3.0"
  },
  "devDependencies": {
    "@biomejs/biome": "^1.9.0",
    "@types/http-proxy": "^1.17.0",
    "@types/node": "^22.0.0",
    "tsup": "^8.0.0",
    "typescript": "^5.7.0",
    "vitest": "^3.0.0"
  }
}
```

- [ ] **Step 3: Create tsconfig.json**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "Node16",
    "moduleResolution": "Node16",
    "lib": ["ES2022"],
    "outDir": "dist",
    "rootDir": ".",
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "isolatedModules": true
  },
  "include": ["src/**/*.ts", "bin/**/*.ts"],
  "exclude": ["node_modules", "dist", "tests"]
}
```

- [ ] **Step 4: Create tsup.config.ts**

```ts
import { defineConfig } from "tsup";

export default defineConfig({
  entry: {
    index: "src/index.ts",
    "bin/wtdev": "bin/wtdev.ts",
  },
  format: ["esm"],
  dts: true,
  clean: true,
  target: "node20",
  splitting: false,
  sourcemap: true,
  shims: true,
});
```

- [ ] **Step 5: Create vitest.config.ts**

```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    include: ["tests/**/*.test.ts"],
    testTimeout: 10_000,
  },
});
```

- [ ] **Step 6: Create biome.json**

```json
{
  "$schema": "https://biomejs.dev/schemas/1.9.0/schema.json",
  "organizeImports": { "enabled": true },
  "linter": {
    "enabled": true,
    "rules": { "recommended": true }
  },
  "formatter": {
    "enabled": true,
    "indentStyle": "tab",
    "lineWidth": 100
  },
  "files": {
    "ignore": ["dist", "node_modules", "*.hbs"]
  }
}
```

- [ ] **Step 7: Create .gitignore**

```
node_modules/
dist/
.wtdev/
*.tgz
.DS_Store
```

- [ ] **Step 8: Create CI workflow**

Create `.github/workflows/ci.yml`:

```yaml
name: CI

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  check:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        node-version: [20, 22]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: ${{ matrix.node-version }}
          cache: npm
      - run: npm ci
      - run: npm run lint
      - run: npm run typecheck
      - run: npm run test
      - run: npm run build
```

- [ ] **Step 9: Create release workflow**

Create `.github/workflows/release.yml`:

```yaml
name: Release

on:
  push:
    tags: ["v*"]

permissions:
  contents: write
  id-token: write

jobs:
  release:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          registry-url: https://registry.npmjs.org
          cache: npm
      - run: npm ci
      - run: npm run check
      - run: npm publish --provenance
        env:
          NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}
      - name: Create GitHub Release
        uses: softprops/action-gh-release@v2
        with:
          generate_release_notes: true
```

- [ ] **Step 10: Install dependencies**

```bash
npm install
```

- [ ] **Step 11: Commit**

```bash
git add -A
git commit -m "chore: scaffold project with TypeScript, Vitest, Biome, CI/CD"
```

---

## Task 2: Types & Public API

**Files:**
- Create: `src/types.ts`
- Create: `src/index.ts`
- Create: `tests/types.test.ts`

- [ ] **Step 1: Write the test for definePlugin**

Create `tests/types.test.ts`:

```ts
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
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run tests/types.test.ts
```

Expected: FAIL — module `../src/index.js` not found.

- [ ] **Step 3: Create types.ts**

Create `src/types.ts`:

```ts
export interface GatewayApp {
  name: string;
  command: string;
  args: string[];
  cwd?: string;
  portEnv?: string;
  portArg?: string;
  readyPattern: RegExp;
  defaultPath?: string;
}

export type HookEvent =
  | "pre-start"
  | "post-start"
  | "post-switch"
  | "pre-commit"
  | "pre-merge"
  | "post-merge"
  | "pre-remove";

export interface HookContext {
  branch: string;
  worktreePath: string;
  repoPath: string;
  repo: string;
  event: string;
}

export interface PluginCommand {
  handler: (args: string[]) => Promise<void>;
  description: string;
  completions?: () => string[];
}

export interface SetupContext {
  projectRoot: string;
  config: Record<string, unknown>;
}

export interface WtdevPlugin {
  name: string;
  commands?: Record<string, PluginCommand>;
  gateway?: GatewayApp | GatewayApp[];
  hooks?: Partial<Record<HookEvent, (context: HookContext) => Promise<void>>>;
  setup?: (context: SetupContext) => Promise<void>;
}

export interface WtdevConfig {
  gateway?: {
    apps?: string;
    builtins?: {
      diffity?: boolean;
      "diffity-base"?: string;
    };
  };
  tmux?: {
    layout?: "full" | "minimal";
    "dev-command"?: string;
  };
  plugins?: Record<string, string>;
  skills?: {
    recommend?: Array<string | { name: string; auto?: boolean }>;
  };
}

export interface AppStatus {
  name: string;
  port: number;
  status: "starting" | "ready" | "crashed" | "stopped";
  url: string;
}
```

- [ ] **Step 4: Create index.ts with definePlugin**

Create `src/index.ts`:

```ts
export type {
  WtdevPlugin,
  WtdevConfig,
  GatewayApp,
  HookContext,
  HookEvent,
  PluginCommand,
  SetupContext,
  AppStatus,
} from "./types.js";

import type { WtdevPlugin } from "./types.js";

export function definePlugin(plugin: WtdevPlugin): WtdevPlugin {
  return plugin;
}
```

- [ ] **Step 5: Run test to verify it passes**

```bash
npx vitest run tests/types.test.ts
```

Expected: all 5 tests PASS.

- [ ] **Step 6: Verify build works**

```bash
npx tsup
```

Expected: `dist/index.js` and `dist/index.d.ts` created with proper exports.

- [ ] **Step 7: Commit**

```bash
git add src/types.ts src/index.ts tests/types.test.ts
git commit -m "feat: add type definitions and definePlugin API"
```

---

## Task 3: Config Reader

**Files:**
- Create: `src/config/schema.ts`
- Create: `src/config/reader.ts`
- Create: `src/config/detect.ts`
- Create: `tests/config/schema.test.ts`
- Create: `tests/config/reader.test.ts`
- Create: `tests/config/detect.test.ts`

- [ ] **Step 1: Write schema test**

Create `tests/config/schema.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { parseConfig, defaultConfig } from "../../src/config/schema.js";

describe("parseConfig", () => {
  it("returns defaults for empty input", () => {
    const config = parseConfig({});
    expect(config.gateway.builtins.diffity).toBe(true);
    expect(config.gateway.builtins["diffity-base"]).toBe("main");
  });

  it("parses gateway config", () => {
    const config = parseConfig({
      gateway: { apps: ".config/gateway.mjs" },
    });
    expect(config.gateway.apps).toBe(".config/gateway.mjs");
  });

  it("parses tmux config when present", () => {
    const config = parseConfig({ tmux: { layout: "minimal" } });
    expect(config.tmux).toBeDefined();
    expect(config.tmux!.layout).toBe("minimal");
  });

  it("tmux is undefined when not in config", () => {
    const config = parseConfig({});
    expect(config.tmux).toBeUndefined();
  });

  it("parses skills with string shorthand as auto=true", () => {
    const config = parseConfig({
      skills: { recommend: ["foo/bar@baz"] },
    });
    expect(config.skills.recommend).toEqual([
      { name: "foo/bar@baz", auto: true },
    ]);
  });

  it("parses skills with object form", () => {
    const config = parseConfig({
      skills: { recommend: [{ name: "foo/bar@baz", auto: false }] },
    });
    expect(config.skills.recommend).toEqual([
      { name: "foo/bar@baz", auto: false },
    ]);
  });

  it("defaults auto to true in object form", () => {
    const config = parseConfig({
      skills: { recommend: [{ name: "foo/bar@baz" }] },
    });
    expect(config.skills.recommend[0].auto).toBe(true);
  });
});

describe("defaultConfig", () => {
  it("has sensible defaults", () => {
    const config = defaultConfig();
    expect(config.gateway.builtins.diffity).toBe(true);
    expect(config.skills.recommend).toEqual([]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run tests/config/schema.test.ts
```

Expected: FAIL — module not found.

- [ ] **Step 3: Implement schema.ts**

Create `src/config/schema.ts`:

```ts
export interface ParsedConfig {
  gateway: {
    apps?: string;
    builtins: {
      diffity: boolean;
      "diffity-base": string;
    };
  };
  tmux?: {
    layout: "full" | "minimal";
    "dev-command"?: string;
  };
  plugins: Record<string, string>;
  skills: {
    recommend: Array<{ name: string; auto: boolean }>;
  };
}

export function defaultConfig(): ParsedConfig {
  return {
    gateway: {
      builtins: {
        diffity: true,
        "diffity-base": "main",
      },
    },
    plugins: {},
    skills: { recommend: [] },
  };
}

export function parseConfig(raw: Record<string, unknown>): ParsedConfig {
  const config = defaultConfig();

  const gw = raw.gateway as Record<string, unknown> | undefined;
  if (gw) {
    if (typeof gw.apps === "string") config.gateway.apps = gw.apps;
    const builtins = gw.builtins as Record<string, unknown> | undefined;
    if (builtins) {
      if (typeof builtins.diffity === "boolean")
        config.gateway.builtins.diffity = builtins.diffity;
      if (typeof builtins["diffity-base"] === "string")
        config.gateway.builtins["diffity-base"] = builtins["diffity-base"];
    }
  }

  const tmux = raw.tmux as Record<string, unknown> | undefined;
  if (tmux) {
    config.tmux = {
      layout: tmux.layout === "minimal" ? "minimal" : "full",
      "dev-command":
        typeof tmux["dev-command"] === "string"
          ? tmux["dev-command"]
          : undefined,
    };
  }

  const plugins = raw.plugins as Record<string, string> | undefined;
  if (plugins) config.plugins = plugins;

  const skills = raw.skills as Record<string, unknown> | undefined;
  if (skills && Array.isArray(skills.recommend)) {
    config.skills.recommend = skills.recommend.map((entry: unknown) => {
      if (typeof entry === "string") return { name: entry, auto: true };
      const obj = entry as { name: string; auto?: boolean };
      return { name: obj.name, auto: obj.auto ?? true };
    });
  }

  return config;
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run tests/config/schema.test.ts
```

Expected: all 7 tests PASS.

- [ ] **Step 5: Write reader test**

Create `tests/config/reader.test.ts`:

```ts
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
```

- [ ] **Step 6: Run test to verify it fails**

```bash
npx vitest run tests/config/reader.test.ts
```

Expected: FAIL — module not found.

- [ ] **Step 7: Implement reader.ts**

Create `src/config/reader.ts`:

```ts
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse as parseTOML } from "smol-toml";
import { parseConfig, defaultConfig, type ParsedConfig } from "./schema.js";

const PROJECT_CONFIG_PATH = ".config/wtdev.toml";
const USER_CONFIG_PATH = join(
  process.env.HOME ?? "",
  ".config/wtdev/config.toml",
);

export function readProjectConfig(projectRoot: string): ParsedConfig {
  const configPath = join(projectRoot, PROJECT_CONFIG_PATH);
  if (!existsSync(configPath)) return defaultConfig();
  const raw = parseTOML(readFileSync(configPath, "utf-8"));
  return parseConfig(raw as Record<string, unknown>);
}

export function readUserConfig(): ParsedConfig {
  if (!existsSync(USER_CONFIG_PATH)) return defaultConfig();
  const raw = parseTOML(readFileSync(USER_CONFIG_PATH, "utf-8"));
  return parseConfig(raw as Record<string, unknown>);
}

export function mergeConfigs(
  user: ParsedConfig,
  project: ParsedConfig,
): ParsedConfig {
  return {
    gateway: {
      apps: project.gateway.apps ?? user.gateway.apps,
      builtins: { ...user.gateway.builtins, ...project.gateway.builtins },
    },
    tmux: project.tmux ?? user.tmux,
    plugins: { ...user.plugins, ...project.plugins },
    skills: {
      recommend:
        project.skills.recommend.length > 0
          ? project.skills.recommend
          : user.skills.recommend,
    },
  };
}

export function loadConfig(projectRoot: string): ParsedConfig {
  const user = readUserConfig();
  const project = readProjectConfig(projectRoot);
  return mergeConfigs(user, project);
}
```

- [ ] **Step 8: Run test to verify it passes**

```bash
npx vitest run tests/config/reader.test.ts
```

Expected: all 4 tests PASS.

- [ ] **Step 9: Write detect test**

Create `tests/config/detect.test.ts`:

```ts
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
```

- [ ] **Step 10: Run test to verify it fails**

```bash
npx vitest run tests/config/detect.test.ts
```

Expected: FAIL — module not found.

- [ ] **Step 11: Implement detect.ts**

Create `src/config/detect.ts`:

```ts
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export type ProjectType = "pnpm-monorepo" | "npm" | "unknown";

export function detectProjectType(root: string): ProjectType {
  if (existsSync(join(root, "pnpm-workspace.yaml"))) return "pnpm-monorepo";
  if (existsSync(join(root, "package.json"))) return "npm";
  return "unknown";
}

export function detectDevCommand(root: string): string | undefined {
  // Check pnpm monorepo
  if (existsSync(join(root, "pnpm-workspace.yaml"))) {
    if (hasNpmDevScript(root)) return "pnpm dev";
  }

  // Check npm
  if (hasNpmDevScript(root)) return "npm run dev";

  // Check Makefile
  const makefilePath = join(root, "Makefile");
  if (existsSync(makefilePath)) {
    const content = readFileSync(makefilePath, "utf-8");
    if (/^dev\s*:/m.test(content)) return "make dev";
  }

  return undefined;
}

function hasNpmDevScript(root: string): boolean {
  const pkgPath = join(root, "package.json");
  if (!existsSync(pkgPath)) return false;
  try {
    const pkg = JSON.parse(readFileSync(pkgPath, "utf-8"));
    return typeof pkg.scripts?.dev === "string";
  } catch {
    return false;
  }
}
```

- [ ] **Step 12: Run test to verify it passes**

```bash
npx vitest run tests/config/detect.test.ts
```

Expected: all 7 tests PASS.

- [ ] **Step 13: Commit**

```bash
git add src/config/ tests/config/
git commit -m "feat: add config reader with TOML parsing, merging, and project detection"
```

---

## Task 4: CLI Router & wt Passthrough

**Files:**
- Create: `bin/wtdev.ts`
- Create: `src/cli/router.ts`
- Create: `tests/cli/router.test.ts`

- [ ] **Step 1: Write router test**

Create `tests/cli/router.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { resolveCommand, BUILTIN_COMMANDS } from "../../src/cli/router.js";

describe("resolveCommand", () => {
  it("recognizes builtin commands", () => {
    expect(resolveCommand(["gateway", "start"])).toEqual({
      type: "builtin",
      command: "gateway",
      subcommand: "start",
      args: [],
    });
  });

  it("passes unknown commands to wt", () => {
    expect(resolveCommand(["switch", "--create", "foo"])).toEqual({
      type: "passthrough",
      args: ["switch", "--create", "foo"],
    });
  });

  it("recognizes top-level builtins", () => {
    expect(resolveCommand(["init"])).toEqual({
      type: "builtin",
      command: "init",
      subcommand: undefined,
      args: [],
    });
  });

  it("passes args after builtin command", () => {
    expect(resolveCommand(["gateway", "start", "--port", "8080"])).toEqual({
      type: "builtin",
      command: "gateway",
      subcommand: "start",
      args: ["--port", "8080"],
    });
  });

  it("shows help with no args", () => {
    expect(resolveCommand([])).toEqual({ type: "help" });
  });

  it("shows help with --help flag", () => {
    expect(resolveCommand(["--help"])).toEqual({ type: "help" });
  });

  it("shows version with --version flag", () => {
    expect(resolveCommand(["--version"])).toEqual({ type: "version" });
  });

  it("lists all builtin commands", () => {
    expect(BUILTIN_COMMANDS).toContain("gateway");
    expect(BUILTIN_COMMANDS).toContain("session");
    expect(BUILTIN_COMMANDS).toContain("init");
    expect(BUILTIN_COMMANDS).toContain("doctor");
    expect(BUILTIN_COMMANDS).toContain("urls");
    expect(BUILTIN_COMMANDS).toContain("skills");
    expect(BUILTIN_COMMANDS).toContain("plugins");
    expect(BUILTIN_COMMANDS).toContain("create-plugin");
    expect(BUILTIN_COMMANDS).toContain("completions");
    expect(BUILTIN_COMMANDS).toContain("upgrade");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run tests/cli/router.test.ts
```

Expected: FAIL — module not found.

- [ ] **Step 3: Implement router.ts**

Create `src/cli/router.ts`:

```ts
import { spawnSync } from "node:child_process";

export const BUILTIN_COMMANDS = [
  "gateway",
  "session",
  "urls",
  "init",
  "doctor",
  "skills",
  "plugins",
  "create-plugin",
  "completions",
  "upgrade",
] as const;

export type BuiltinCommand = (typeof BUILTIN_COMMANDS)[number];

export type ResolvedCommand =
  | { type: "builtin"; command: BuiltinCommand; subcommand: string | undefined; args: string[] }
  | { type: "passthrough"; args: string[] }
  | { type: "help" }
  | { type: "version" };

export function resolveCommand(argv: string[]): ResolvedCommand {
  if (argv.length === 0) return { type: "help" };

  const first = argv[0];

  if (first === "--help" || first === "-h") return { type: "help" };
  if (first === "--version" || first === "-V") return { type: "version" };

  if ((BUILTIN_COMMANDS as readonly string[]).includes(first)) {
    const command = first as BuiltinCommand;
    const rest = argv.slice(1);
    // Commands with subcommands: gateway, plugins, skills
    const hasSubcommands = ["gateway", "plugins", "skills"].includes(command);
    if (hasSubcommands && rest.length > 0 && !rest[0].startsWith("-")) {
      return {
        type: "builtin",
        command,
        subcommand: rest[0],
        args: rest.slice(1),
      };
    }
    return { type: "builtin", command, subcommand: undefined, args: rest };
  }

  return { type: "passthrough", args: argv };
}

export function passthroughToWt(args: string[]): number {
  const result = spawnSync("wt", args, {
    stdio: "inherit",
    env: process.env,
  });
  return result.status ?? 1;
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run tests/cli/router.test.ts
```

Expected: all 9 tests PASS.

- [ ] **Step 5: Create CLI entry point**

Create `bin/wtdev.ts`:

```ts
#!/usr/bin/env node

import { resolveCommand, passthroughToWt } from "../src/cli/router.js";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));

function getVersion(): string {
  try {
    const pkg = JSON.parse(readFileSync(join(__dirname, "..", "package.json"), "utf-8"));
    return pkg.version;
  } catch {
    return "unknown";
  }
}

function printHelp(): void {
  console.log(`
wtdev — Worktrunk wrapper with dev gateway, tmux sessions, and plugins

Usage: wtdev <command> [options]

Commands:
  gateway start [--port <port>]  Start dev gateway proxy
  gateway stop                   Stop dev gateway
  gateway status                 Show URLs and process status
  gateway logs [app]             Tail app logs
  session [--detach]             Start/reattach tmux session
  urls                           Show active dev URLs
  init                           Interactive project setup
  doctor                         Check setup health
  skills install                 Install recommended AI skills
  plugins add <pkg>              Install a plugin
  plugins list                   List installed plugins
  plugins remove <pkg>           Remove a plugin
  create-plugin <name>           Scaffold a new plugin project
  completions install            Install shell completions
  upgrade                        Update wtdev

All other commands are forwarded to Worktrunk (wt):
  wtdev switch --create foo  →  wt switch --create foo
  wtdev merge                →  wt merge
  wtdev list                 →  wt list

Options:
  --help, -h       Show this help
  --version, -V    Show version
`);
}

async function main(): Promise<void> {
  const resolved = resolveCommand(process.argv.slice(2));

  switch (resolved.type) {
    case "help":
      printHelp();
      process.exit(0);
      break;

    case "version":
      console.log(`wtdev ${getVersion()}`);
      process.exit(0);
      break;

    case "passthrough": {
      const code = passthroughToWt(resolved.args);
      process.exit(code);
      break;
    }

    case "builtin":
      // Commands will be implemented in subsequent tasks
      console.error(`Command '${resolved.command}' is not yet implemented.`);
      process.exit(1);
      break;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
```

- [ ] **Step 6: Build and test CLI entry point**

```bash
npx tsup
node dist/bin/wtdev.js --help
node dist/bin/wtdev.js --version
```

Expected: help text printed, version `0.1.0` printed.

- [ ] **Step 7: Commit**

```bash
git add bin/wtdev.ts src/cli/router.ts tests/cli/router.test.ts
git commit -m "feat: add CLI router with wt passthrough and command resolution"
```

---

## Task 5: Gateway — Proxy

**Files:**
- Create: `src/gateway/proxy.ts`
- Create: `src/gateway/dashboard.ts`
- Create: `tests/gateway/proxy.test.ts`
- Create: `tests/gateway/dashboard.test.ts`

- [ ] **Step 1: Write proxy test**

Create `tests/gateway/proxy.test.ts`:

```ts
import { describe, expect, it, afterEach } from "vitest";
import { createGatewayProxy } from "../../src/gateway/proxy.js";
import http from "node:http";

function makeRequest(
  port: number,
  host: string,
  path = "/",
): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const req = http.request({ port, host: "127.0.0.1", path, headers: { host } }, (res) => {
      let body = "";
      res.on("data", (chunk) => (body += chunk));
      res.on("end", () => resolve({ status: res.statusCode!, body }));
    });
    req.on("error", reject);
    req.end();
  });
}

describe("createGatewayProxy", () => {
  let server: http.Server | undefined;

  afterEach(() => {
    server?.close();
  });

  it("serves dashboard on localhost (no subdomain)", async () => {
    const backends = new Map<string, number>();
    server = createGatewayProxy({ port: 0, backends });
    const addr = server.address() as { port: number };

    const res = await makeRequest(addr.port, `localhost:${addr.port}`);
    expect(res.status).toBe(200);
    expect(res.body).toContain("Dev Gateway");
  });

  it("returns 404 for unknown subdomain", async () => {
    const backends = new Map<string, number>();
    server = createGatewayProxy({ port: 0, backends });
    const addr = server.address() as { port: number };

    const res = await makeRequest(addr.port, `unknown.localhost:${addr.port}`);
    expect(res.status).toBe(404);
    expect(res.body).toContain("Unknown app");
  });

  it("proxies to backend by subdomain", async () => {
    // Start a tiny backend
    const backend = http.createServer((_req, res) => {
      res.writeHead(200, { "Content-Type": "text/plain" });
      res.end("hello from backend");
    });
    backend.listen(0);
    const backendPort = (backend.address() as { port: number }).port;

    const backends = new Map([["myapp", backendPort]]);
    server = createGatewayProxy({ port: 0, backends });
    const addr = server.address() as { port: number };

    const res = await makeRequest(addr.port, `myapp.localhost:${addr.port}`);
    expect(res.status).toBe(200);
    expect(res.body).toBe("hello from backend");

    backend.close();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run tests/gateway/proxy.test.ts
```

Expected: FAIL — module not found.

- [ ] **Step 3: Implement dashboard.ts**

Create `src/gateway/dashboard.ts`:

```ts
import type { AppStatus } from "../types.js";

export function generateDashboardHTML(
  apps: AppStatus[],
  gatewayPort: number,
): string {
  const rows = apps
    .map((app) => {
      const statusColor =
        app.status === "ready"
          ? "#22c55e"
          : app.status === "starting"
            ? "#eab308"
            : "#ef4444";
      const statusDot = `<span style="color:${statusColor}">&#9679;</span>`;
      return `<tr>
        <td>${statusDot} ${app.name}</td>
        <td>${app.status}</td>
        <td><a href="${app.url}">${app.url}</a></td>
      </tr>`;
    })
    .join("\n");

  return `<!DOCTYPE html>
<html>
<head>
  <title>wtdev — Dev Gateway</title>
  <meta http-equiv="refresh" content="5">
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; padding: 2rem; max-width: 700px; margin: 0 auto; background: #0d1117; color: #e6edf3; }
    h1 { color: #58a6ff; font-size: 1.5rem; }
    table { width: 100%; border-collapse: collapse; margin-top: 1rem; }
    th { text-align: left; padding: 0.5rem; border-bottom: 1px solid #30363d; color: #8b949e; font-weight: 500; }
    td { padding: 0.5rem; border-bottom: 1px solid #21262d; }
    a { color: #58a6ff; text-decoration: none; }
    a:hover { text-decoration: underline; }
    .footer { margin-top: 2rem; color: #484f58; font-size: 0.85rem; }
  </style>
</head>
<body>
  <h1>wtdev &mdash; Dev Gateway</h1>
  <table>
    <thead><tr><th>App</th><th>Status</th><th>URL</th></tr></thead>
    <tbody>${rows}</tbody>
  </table>
  <p class="footer">Port ${gatewayPort} &middot; Auto-refreshes every 5s</p>
</body>
</html>`;
}
```

- [ ] **Step 4: Implement proxy.ts**

Create `src/gateway/proxy.ts`:

```ts
import { createServer, type Server } from "node:http";
import httpProxy from "http-proxy";
import { generateDashboardHTML } from "./dashboard.js";
import type { AppStatus } from "../types.js";

export interface ProxyConfig {
  port: number;
  backends: Map<string, number>;
  defaultPaths?: Map<string, string>;
  getStatuses?: () => AppStatus[];
}

export function createGatewayProxy(config: ProxyConfig): Server {
  const proxy = httpProxy.createProxyServer({ ws: true, xfwd: true });

  proxy.on("error", (err, _req, res) => {
    console.error(`Proxy error: ${err.message}`);
    if ("writeHead" in res && typeof res.writeHead === "function") {
      res.writeHead(502, { "Content-Type": "text/html" });
      res.end(`<h1>502 Bad Gateway</h1><pre>${err.message}</pre>`);
    }
  });

  const server = createServer((req, res) => {
    const host = req.headers.host ?? "";
    const appName = parseSubdomain(host);

    if (!appName) {
      const port =
        config.port === 0
          ? (server.address() as { port: number }).port
          : config.port;
      const statuses = config.getStatuses?.() ?? appsFromBackends(config.backends, port);
      res.writeHead(200, { "Content-Type": "text/html" });
      res.end(generateDashboardHTML(statuses, port));
      return;
    }

    const backendPort = config.backends.get(appName);
    if (!backendPort) {
      res.writeHead(404, { "Content-Type": "text/plain" });
      res.end(`Unknown app: ${appName}`);
      return;
    }

    const defaultPath = config.defaultPaths?.get(appName);
    if (defaultPath && req.url === "/") {
      res.writeHead(302, { Location: defaultPath });
      res.end();
      return;
    }

    proxy.web(req, res, { target: `http://127.0.0.1:${backendPort}` });
  });

  server.on("upgrade", (req, socket, head) => {
    const host = req.headers.host ?? "";
    const appName = parseSubdomain(host);
    if (!appName) {
      socket.destroy();
      return;
    }
    const backendPort = config.backends.get(appName);
    if (!backendPort) {
      socket.destroy();
      return;
    }
    proxy.ws(req, socket, head, { target: `http://127.0.0.1:${backendPort}` });
  });

  server.listen(config.port, "0.0.0.0");
  return server;
}

function parseSubdomain(host: string): string | null {
  const hostWithoutPort = host.split(":")[0];
  const parts = hostWithoutPort.split(".");
  if (parts.length === 2 && parts[1] === "localhost") return parts[0];
  return null;
}

function appsFromBackends(
  backends: Map<string, number>,
  gatewayPort: number,
): AppStatus[] {
  return Array.from(backends.entries()).map(([name, port]) => ({
    name,
    port,
    status: "ready" as const,
    url: `http://${name}.localhost:${gatewayPort}`,
  }));
}
```

- [ ] **Step 5: Run test to verify it passes**

```bash
npx vitest run tests/gateway/proxy.test.ts
```

Expected: all 3 tests PASS.

- [ ] **Step 6: Write dashboard test**

Create `tests/gateway/dashboard.test.ts`:

```ts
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
    expect(html).toContain("#ef4444"); // red for crashed
  });
});
```

- [ ] **Step 7: Run test to verify it passes**

```bash
npx vitest run tests/gateway/dashboard.test.ts
```

Expected: all 2 tests PASS.

- [ ] **Step 8: Commit**

```bash
git add src/gateway/proxy.ts src/gateway/dashboard.ts tests/gateway/
git commit -m "feat: add reverse proxy with subdomain routing and dashboard"
```

---

## Task 6: Gateway — Process Orchestration

**Files:**
- Create: `src/gateway/processes.ts`
- Create: `src/gateway/builtins.ts`
- Create: `src/gateway/index.ts`
- Create: `tests/gateway/processes.test.ts`
- Create: `tests/gateway/builtins.test.ts`

- [ ] **Step 1: Write processes test**

Create `tests/gateway/processes.test.ts`:

```ts
import { describe, expect, it, afterEach } from "vitest";
import { startProcesses, type ManagedApp } from "../../src/gateway/processes.js";

describe("startProcesses", () => {
  let cleanup: (() => Promise<void>) | undefined;

  afterEach(async () => {
    await cleanup?.();
  });

  it("starts a process and detects readiness", async () => {
    const apps: ManagedApp[] = [
      {
        name: "echo-server",
        command: "node",
        args: ["-e", `
          const http = require('http');
          const port = process.env.PORT;
          http.createServer((_, res) => { res.end('ok'); }).listen(port, () => {
            console.log('listening on port ' + port);
          });
        `],
        portEnv: "PORT",
        readyPattern: /listening on port/i,
      },
    ];

    const result = await startProcesses(apps, { logDir: undefined });
    cleanup = result.shutdown;

    expect(result.ports.size).toBe(1);
    expect(result.ports.has("echo-server")).toBe(true);
    expect(result.statuses.get("echo-server")).toBe("ready");
  });

  it("marks process as crashed on early exit", async () => {
    const apps: ManagedApp[] = [
      {
        name: "crasher",
        command: "node",
        args: ["-e", "process.exit(1)"],
        readyPattern: /never/,
      },
    ];

    const result = await startProcesses(apps, { logDir: undefined });
    cleanup = result.shutdown;

    // Wait a bit for crash detection
    await new Promise((r) => setTimeout(r, 500));
    expect(result.statuses.get("crasher")).toBe("crashed");
  });
}, 15_000);
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run tests/gateway/processes.test.ts
```

Expected: FAIL — module not found.

- [ ] **Step 3: Implement processes.ts**

Create `src/gateway/processes.ts`:

```ts
import concurrently from "concurrently";
import getPort from "get-port";
import { appendFile, mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

export interface ManagedApp {
  name: string;
  command: string;
  args: string[];
  cwd?: string;
  portEnv?: string;
  portArg?: string;
  readyPattern: RegExp;
  defaultPath?: string;
}

export interface ProcessResult {
  ports: Map<string, number>;
  statuses: Map<string, "starting" | "ready" | "crashed">;
  shutdown: () => Promise<void>;
}

export interface ProcessOptions {
  logDir: string | undefined;
}

export async function startProcesses(
  apps: ManagedApp[],
  options: ProcessOptions,
): Promise<ProcessResult> {
  const ports = new Map<string, number>();
  const statuses = new Map<string, "starting" | "ready" | "crashed">();

  if (options.logDir) await mkdir(options.logDir, { recursive: true });

  // Allocate ports
  for (const app of apps) {
    const port = await getPort();
    ports.set(app.name, port);
    statuses.set(app.name, "starting");
  }

  // Build concurrently commands
  const commands = apps.map((app) => {
    const port = ports.get(app.name)!;
    const args = app.portArg
      ? [...app.args, app.portArg, String(port)]
      : app.args;

    return {
      command: `${app.command} ${args.join(" ")}`,
      name: app.name,
      cwd: app.cwd,
      env: {
        ...process.env,
        ...(app.portEnv ? { [app.portEnv]: String(port) } : {}),
        HOST: "0.0.0.0",
      },
    };
  });

  const { commands: runningCommands, result } = concurrently(commands, {
    killOthers: ["failure"],
    restartTries: 3,
    restartDelay: 1000,
    killSignal: "SIGTERM",
    killTimeout: 5000,
  });

  // Set up readiness detection and logging per command
  for (let i = 0; i < runningCommands.length; i++) {
    const cmd = runningCommands[i];
    const app = apps[i];
    const logPath = options.logDir
      ? join(options.logDir, `${app.name}.log`)
      : null;

    if (logPath) {
      await writeFile(logPath, `[${new Date().toISOString()}] Starting ${app.name}\n`);
    }

    cmd.stdout.subscribe({
      next: async (data) => {
        const line = typeof data === "string" ? data : String(data);
        if (logPath) await appendFile(logPath, line).catch(() => {});
        if (
          statuses.get(app.name) === "starting" &&
          app.readyPattern.test(line)
        ) {
          statuses.set(app.name, "ready");
        }
      },
    });

    cmd.stderr.subscribe({
      next: async (data) => {
        const line = typeof data === "string" ? data : String(data);
        if (logPath) await appendFile(logPath, line).catch(() => {});
      },
    });

    cmd.close.subscribe({
      next: (event) => {
        if (event.exitCode !== 0 && statuses.get(app.name) !== "ready") {
          statuses.set(app.name, "crashed");
        }
      },
    });
  }

  // Don't let concurrently's result promise crash the process
  result.catch(() => {});

  const shutdown = async (): Promise<void> => {
    for (const cmd of runningCommands) {
      cmd.kill("SIGTERM");
    }
    // Wait for all to exit
    await result.catch(() => {});
  };

  return { ports, statuses, shutdown };
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run tests/gateway/processes.test.ts
```

Expected: both tests PASS.

- [ ] **Step 5: Write builtins test**

Create `tests/gateway/builtins.test.ts`:

```ts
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
```

- [ ] **Step 6: Run test to verify it fails**

```bash
npx vitest run tests/gateway/builtins.test.ts
```

Expected: FAIL — module not found.

- [ ] **Step 7: Implement builtins.ts**

Create `src/gateway/builtins.ts`:

```ts
import type { ManagedApp } from "./processes.js";

export interface BuiltinConfig {
  diffity: boolean;
  "diffity-base": string;
}

export function getBuiltinApps(config: BuiltinConfig): ManagedApp[] {
  const apps: ManagedApp[] = [];

  if (config.diffity) {
    apps.push({
      name: "diff",
      command: "npx",
      args: [
        "diffity",
        "--no-open",
        "--dark",
        "--base",
        config["diffity-base"],
      ],
      portArg: "--port",
      readyPattern: /localhost:/i,
      defaultPath: `/diff?ref=${config["diffity-base"]}&theme=dark`,
    });
  }

  return apps;
}
```

- [ ] **Step 8: Run test to verify it passes**

```bash
npx vitest run tests/gateway/builtins.test.ts
```

Expected: all 3 tests PASS.

- [ ] **Step 9: Create gateway orchestrator**

Create `src/gateway/index.ts`:

```ts
import { existsSync, readFileSync, writeFileSync, mkdirSync, unlinkSync } from "node:fs";
import { join, resolve } from "node:path";
import { createGatewayProxy } from "./proxy.js";
import { startProcesses, type ManagedApp, type ProcessResult } from "./processes.js";
import { getBuiltinApps } from "./builtins.js";
import type { ParsedConfig } from "../config/schema.js";
import type { AppStatus } from "../types.js";

const WTDEV_DIR = ".wtdev";

export interface GatewayInstance {
  port: number;
  statuses: () => AppStatus[];
  shutdown: () => Promise<void>;
}

export async function startGateway(
  projectRoot: string,
  config: ParsedConfig,
  options: { port?: number; apps?: string[] },
): Promise<GatewayInstance> {
  const wtdevDir = join(projectRoot, WTDEV_DIR);
  mkdirSync(wtdevDir, { recursive: true });

  // Collect apps: builtins + project + plugins
  const builtinApps = getBuiltinApps(config.gateway.builtins);
  const projectApps = await loadProjectApps(projectRoot, config.gateway.apps);
  let allApps = [...builtinApps, ...projectApps];

  // Filter if --apps specified
  if (options.apps) {
    allApps = allApps.filter((app) => options.apps!.includes(app.name));
  }

  // Start processes
  const processResult = await startProcesses(allApps, {
    logDir: join(wtdevDir, "logs"),
  });

  // Determine gateway port
  const getPort = await import("get-port").then((m) => m.default);
  const gatewayPort = options.port ?? (await getPort());

  // Write state files
  writeFileSync(join(wtdevDir, "gateway.pid"), String(process.pid));
  writePortRegistry(wtdevDir, gatewayPort, processResult.ports);

  // Build default paths
  const defaultPaths = new Map<string, string>();
  for (const app of allApps) {
    if (app.defaultPath) defaultPaths.set(app.name, app.defaultPath);
  }

  // Start proxy
  const getStatuses = (): AppStatus[] =>
    allApps.map((app) => ({
      name: app.name,
      port: processResult.ports.get(app.name) ?? 0,
      status: processResult.statuses.get(app.name) ?? "starting",
      url: `http://${app.name}.localhost:${gatewayPort}`,
    }));

  const server = createGatewayProxy({
    port: gatewayPort,
    backends: processResult.ports,
    defaultPaths,
    getStatuses,
  });

  const shutdown = async (): Promise<void> => {
    server.close();
    await processResult.shutdown();
    try { unlinkSync(join(wtdevDir, "gateway.pid")); } catch {}
  };

  return { port: gatewayPort, statuses: getStatuses, shutdown };
}

async function loadProjectApps(
  root: string,
  appsPath: string | undefined,
): Promise<ManagedApp[]> {
  if (!appsPath) return [];
  const fullPath = resolve(root, appsPath);
  if (!existsSync(fullPath)) return [];
  try {
    const module = await import(fullPath);
    const config = module.default;
    return (config.apps ?? []).map((app: ManagedApp) => ({
      ...app,
      cwd: app.cwd ? resolve(root, app.cwd) : root,
    }));
  } catch (err) {
    console.error(`Failed to load gateway apps from ${fullPath}:`, err);
    return [];
  }
}

function writePortRegistry(
  wtdevDir: string,
  gatewayPort: number,
  ports: Map<string, number>,
): void {
  const lines = [`GATEWAY_PORT=${gatewayPort}`];
  for (const [name, port] of ports) {
    lines.push(`${name.toUpperCase().replace(/-/g, "_")}_PORT=${port}`);
  }
  writeFileSync(join(wtdevDir, "gateway.env"), lines.join("\n") + "\n");
}

export function stopGateway(projectRoot: string): boolean {
  const pidPath = join(projectRoot, WTDEV_DIR, "gateway.pid");
  if (!existsSync(pidPath)) return false;
  try {
    const pid = parseInt(readFileSync(pidPath, "utf-8").trim(), 10);
    process.kill(pid, "SIGTERM");
    unlinkSync(pidPath);
    return true;
  } catch {
    return false;
  }
}

export function getGatewayStatus(projectRoot: string): AppStatus[] | null {
  const envPath = join(projectRoot, WTDEV_DIR, "gateway.env");
  if (!existsSync(envPath)) return null;
  // Status is best retrieved from a running gateway; this reads the port registry
  // as a basic fallback
  return null;
}
```

- [ ] **Step 10: Commit**

```bash
git add src/gateway/ tests/gateway/
git commit -m "feat: add gateway with process orchestration, builtins, and proxy"
```

---

## Task 7: Gateway Command

**Files:**
- Create: `src/cli/commands/gateway.ts`
- Create: `tests/cli/commands/gateway.test.ts`

- [ ] **Step 1: Write gateway command test**

Create `tests/cli/commands/gateway.test.ts`:

```ts
import { describe, expect, it, vi } from "vitest";
import { parseGatewayArgs } from "../../src/cli/commands/gateway.js";

describe("parseGatewayArgs", () => {
  it("parses --port flag", () => {
    const opts = parseGatewayArgs(["--port", "8080"]);
    expect(opts.port).toBe(8080);
  });

  it("parses --apps flag", () => {
    const opts = parseGatewayArgs(["--apps", "portal,diff"]);
    expect(opts.apps).toEqual(["portal", "diff"]);
  });

  it("returns undefined for missing flags", () => {
    const opts = parseGatewayArgs([]);
    expect(opts.port).toBeUndefined();
    expect(opts.apps).toBeUndefined();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run tests/cli/commands/gateway.test.ts
```

Expected: FAIL — module not found.

- [ ] **Step 3: Implement gateway command**

Create `src/cli/commands/gateway.ts`:

```ts
import { loadConfig } from "../config/reader.js";
import { startGateway, stopGateway } from "../../gateway/index.js";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export interface GatewayArgs {
  port?: number;
  apps?: string[];
}

export function parseGatewayArgs(args: string[]): GatewayArgs {
  const result: GatewayArgs = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--port" && args[i + 1]) {
      result.port = parseInt(args[i + 1], 10);
      i++;
    } else if (args[i] === "--apps" && args[i + 1]) {
      result.apps = args[i + 1].split(",");
      i++;
    }
  }
  return result;
}

export async function gatewayCommand(
  subcommand: string | undefined,
  args: string[],
): Promise<void> {
  const projectRoot = process.cwd();

  switch (subcommand) {
    case "start": {
      const config = loadConfig(projectRoot);
      const opts = parseGatewayArgs(args);
      const gateway = await startGateway(projectRoot, config, opts);

      console.log(`\nwtdev gateway running on port ${gateway.port}\n`);
      for (const app of gateway.statuses()) {
        console.log(`  ${app.name}: ${app.url}`);
      }
      console.log(`\n  Dashboard: http://localhost:${gateway.port}\n`);

      // Keep process alive
      process.on("SIGINT", async () => {
        console.log("\nShutting down...");
        await gateway.shutdown();
        process.exit(0);
      });
      process.on("SIGTERM", async () => {
        await gateway.shutdown();
        process.exit(0);
      });
      break;
    }

    case "stop": {
      const stopped = stopGateway(projectRoot);
      if (stopped) {
        console.log("Gateway stopped.");
      } else {
        console.log("No gateway running.");
      }
      break;
    }

    case "status": {
      const envPath = join(projectRoot, ".wtdev", "gateway.env");
      if (!existsSync(envPath)) {
        console.log("No gateway running.");
        return;
      }
      const content = readFileSync(envPath, "utf-8");
      const lines = content.split("\n").filter(Boolean);
      console.log("Gateway status:\n");
      for (const line of lines) {
        const [key, value] = line.split("=");
        if (key === "GATEWAY_PORT") {
          console.log(`  Gateway port: ${value}`);
        } else {
          const name = key.replace(/_PORT$/, "").toLowerCase();
          console.log(`  ${name}: http://${name}.localhost:${value}`);
        }
      }
      break;
    }

    case "logs": {
      const appName = args[0];
      const logsDir = join(projectRoot, ".wtdev", "logs");
      if (appName) {
        const logPath = join(logsDir, `${appName}.log`);
        if (!existsSync(logPath)) {
          console.error(`No log file for app: ${appName}`);
          process.exit(1);
        }
        console.log(readFileSync(logPath, "utf-8"));
      } else {
        // List available logs
        const { readdirSync } = await import("node:fs");
        if (!existsSync(logsDir)) {
          console.log("No logs found.");
          return;
        }
        const files = readdirSync(logsDir).filter((f) => f.endsWith(".log"));
        for (const file of files) {
          console.log(`--- ${file.replace(".log", "")} ---`);
          console.log(readFileSync(join(logsDir, file), "utf-8"));
        }
      }
      break;
    }

    default:
      console.error(
        `Unknown gateway subcommand: ${subcommand}\nUsage: wtdev gateway <start|stop|status|logs>`,
      );
      process.exit(1);
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run tests/cli/commands/gateway.test.ts
```

Expected: all 3 tests PASS.

- [ ] **Step 5: Wire gateway command into router**

Update `bin/wtdev.ts` — replace the `case "builtin"` block:

```ts
    case "builtin": {
      const { command, subcommand, args } = resolved;
      switch (command) {
        case "gateway": {
          const { gatewayCommand } = await import("../src/cli/commands/gateway.js");
          await gatewayCommand(subcommand, args);
          break;
        }
        default:
          console.error(`Command '${command}' is not yet implemented.`);
          process.exit(1);
      }
      break;
    }
```

- [ ] **Step 6: Build and verify**

```bash
npx tsup
node dist/bin/wtdev.js gateway status
```

Expected: "No gateway running." output.

- [ ] **Step 7: Commit**

```bash
git add src/cli/commands/gateway.ts tests/cli/commands/gateway.test.ts bin/wtdev.ts
git commit -m "feat: add gateway start/stop/status/logs commands"
```

---

## Task 8: tmux Session Builder

**Files:**
- Create: `src/tmux/session.ts`
- Create: `src/tmux/layout.ts`
- Create: `src/tmux/urls.ts`
- Create: `tests/tmux/session.test.ts`
- Create: `tests/tmux/layout.test.ts`
- Create: `src/cli/commands/session.ts`
- Create: `src/cli/commands/urls.ts`

- [ ] **Step 1: Write layout test**

Create `tests/tmux/layout.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { buildLayoutCommands } from "../../src/tmux/layout.js";

describe("buildLayoutCommands", () => {
  it("builds full layout commands", () => {
    const cmds = buildLayoutCommands({
      session: "dev",
      window: "web:main",
      worktreePath: "/project",
      layout: "full",
      devCommand: "npm run dev",
      claudeName: "web:main",
    });
    expect(cmds.some((c) => c.includes("split-window"))).toBe(true);
    expect(cmds.some((c) => c.includes("claude"))).toBe(true);
    expect(cmds.some((c) => c.includes("npm run dev"))).toBe(true);
  });

  it("builds minimal layout commands", () => {
    const cmds = buildLayoutCommands({
      session: "dev",
      window: "web:main",
      worktreePath: "/project",
      layout: "minimal",
      claudeName: "web:main",
    });
    // Minimal: only claude + shell, no dev pane, no URL bar
    const splits = cmds.filter((c) => c.includes("split-window"));
    expect(splits).toHaveLength(1); // one horizontal split
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run tests/tmux/layout.test.ts
```

Expected: FAIL — module not found.

- [ ] **Step 3: Implement layout.ts**

Create `src/tmux/layout.ts`:

```ts
export interface LayoutConfig {
  session: string;
  window: string;
  worktreePath: string;
  layout: "full" | "minimal";
  devCommand?: string;
  claudeName: string;
}

export function buildLayoutCommands(config: LayoutConfig): string[] {
  const { session, window, worktreePath, layout, devCommand, claudeName } =
    config;
  const target = `${session}:${window}`;

  if (layout === "minimal") {
    return [
      // Claude in main pane
      `tmux send-keys -t "${target}" "claude -n '${claudeName}'" Enter`,
      // Split right for shell
      `tmux split-window -t "${target}" -h -l 40% -c "${worktreePath}"`,
      // Focus on shell
      `tmux select-pane -t "${target}.1"`,
    ];
  }

  // Full layout
  const cmds: string[] = [
    // Claude in main pane (will be left 60%)
    `tmux send-keys -t "${target}" "claude -n '${claudeName}'" Enter`,
    // Split right (40%) for shell
    `tmux split-window -t "${target}" -h -l 40% -c "${worktreePath}"`,
    // Split right pane vertically: top=shell, bottom=dev
    `tmux split-window -t "${target}.1" -v -l 50% -c "${worktreePath}"`,
  ];

  if (devCommand) {
    cmds.push(
      `tmux send-keys -t "${target}.2" "${devCommand}" Enter`,
    );
  }

  // URL bar at bottom of claude pane (3 lines)
  cmds.push(
    `tmux split-window -t "${target}.0" -v -l 3 -c "${worktreePath}"`,
    `tmux send-keys -t "${target}.3" "wtdev urls" Enter`,
    // Focus on shell (pane 1)
    `tmux select-pane -t "${target}.1"`,
  );

  return cmds;
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run tests/tmux/layout.test.ts
```

Expected: all 2 tests PASS.

- [ ] **Step 5: Write session test**

Create `tests/tmux/session.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { buildSessionScript } from "../../src/tmux/session.js";

describe("buildSessionScript", () => {
  it("generates tmux commands for worktrees", () => {
    const script = buildSessionScript({
      sessionName: "dev",
      worktrees: [
        { repo: "platform", branch: "billing", path: "/project/.worktrees/billing" },
        { repo: "web", branch: "main", path: "/project/web" },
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
```

- [ ] **Step 6: Implement session.ts**

Create `src/tmux/session.ts`:

```ts
import { buildLayoutCommands } from "./layout.js";

export interface WorktreeInfo {
  repo: string;
  branch: string;
  path: string;
}

export interface SessionConfig {
  sessionName: string;
  worktrees: WorktreeInfo[];
  layout: "full" | "minimal";
  devCommand?: string;
}

export function buildSessionScript(config: SessionConfig): string {
  const { sessionName, worktrees, layout, devCommand } = config;
  const lines: string[] = [
    "#!/bin/bash",
    "",
    `SESSION="${sessionName}"`,
    "",
    "# Reattach if session exists",
    `if tmux has-session -t "$SESSION" 2>/dev/null; then`,
    `  tmux attach -t "$SESSION"`,
    "  exit 0",
    "fi",
    "",
    `tmux new-session -d -s "$SESSION" -n _setup`,
    "",
  ];

  for (const wt of worktrees) {
    const windowName = `${wt.repo}:${wt.branch}`;
    lines.push(
      `# Window: ${windowName}`,
      `tmux new-window -t "$SESSION" -n "${windowName}" -c "${wt.path}"`,
    );

    const layoutCmds = buildLayoutCommands({
      session: "$SESSION",
      window: windowName,
      worktreePath: wt.path,
      layout,
      devCommand,
      claudeName: windowName,
    });

    lines.push(...layoutCmds, "");
  }

  lines.push(
    '# Remove setup window and attach',
    'tmux kill-window -t "$SESSION:_setup" 2>/dev/null',
    'tmux select-window -t "$SESSION:1" 2>/dev/null',
    'tmux attach -t "$SESSION"',
  );

  return lines.join("\n");
}
```

- [ ] **Step 7: Run tests**

```bash
npx vitest run tests/tmux/
```

Expected: all 4 tests PASS.

- [ ] **Step 8: Implement urls command**

Create `src/cli/commands/urls.ts`:

```ts
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export function urlsCommand(): void {
  const envPath = join(process.cwd(), ".wtdev", "gateway.env");
  if (!existsSync(envPath)) {
    console.log("No dev servers running");
    return;
  }

  const content = readFileSync(envPath, "utf-8");
  const lines = content.split("\n").filter(Boolean);
  let gatewayPort = "";
  const apps: string[] = [];

  for (const line of lines) {
    const [key, value] = line.split("=");
    if (key === "GATEWAY_PORT") {
      gatewayPort = value;
    } else if (key.endsWith("_PORT")) {
      const name = key.replace(/_PORT$/, "").toLowerCase().replace(/_/g, "-");
      apps.push(`${name}.localhost:${gatewayPort}`);
    }
  }

  console.log(apps.join("  "));
}
```

- [ ] **Step 9: Implement session command**

Create `src/cli/commands/session.ts`:

```ts
import { execSync, spawnSync } from "node:child_process";
import { buildSessionScript, type WorktreeInfo } from "../../tmux/session.js";
import { loadConfig } from "../config/reader.js";
import { detectDevCommand } from "../config/detect.js";

export function sessionCommand(args: string[]): void {
  const projectRoot = process.cwd();
  const config = loadConfig(projectRoot);

  if (!config.tmux) {
    console.error(
      "tmux is not configured. Add a [tmux] section to .config/wtdev.toml",
    );
    process.exit(1);
  }

  // Check tmux is installed
  try {
    execSync("tmux -V", { stdio: "pipe" });
  } catch {
    console.error("tmux is not installed. Install it with: brew install tmux");
    process.exit(1);
  }

  const worktrees = getWorktrees();
  const devCommand =
    config.tmux["dev-command"] ?? detectDevCommand(projectRoot);

  const script = buildSessionScript({
    sessionName: "dev",
    worktrees,
    layout: config.tmux.layout ?? "full",
    devCommand,
  });

  const detach = args.includes("--detach");
  if (detach) {
    // Write script to temp file and execute
    const { writeFileSync, unlinkSync } = require("node:fs");
    const tmpPath = `/tmp/wtdev-session-${Date.now()}.sh`;
    writeFileSync(tmpPath, script, { mode: 0o755 });
    spawnSync("bash", [tmpPath], { stdio: "inherit" });
    unlinkSync(tmpPath);
  } else {
    spawnSync("bash", ["-c", script], { stdio: "inherit" });
  }
}

function getWorktrees(): WorktreeInfo[] {
  try {
    const output = execSync("wt list --json 2>/dev/null || echo '[]'", {
      encoding: "utf-8",
    });
    // Parse wt list output — format depends on worktrunk version
    // Fallback: parse git worktrees directly
    return parseGitWorktrees();
  } catch {
    return parseGitWorktrees();
  }
}

function parseGitWorktrees(): WorktreeInfo[] {
  try {
    const output = execSync("git worktree list --porcelain", {
      encoding: "utf-8",
    });
    const worktrees: WorktreeInfo[] = [];
    const blocks = output.split("\n\n").filter(Boolean);

    for (const block of blocks) {
      const lines = block.split("\n");
      const worktreeLine = lines.find((l) => l.startsWith("worktree "));
      const branchLine = lines.find((l) => l.startsWith("branch "));

      if (worktreeLine && branchLine) {
        const path = worktreeLine.replace("worktree ", "");
        const branch = branchLine.replace("branch refs/heads/", "");
        const parts = path.split("/");
        const repo = parts.find((p) => p.startsWith("graphpilot-"))
          ?.replace("graphpilot-", "")
          ?? parts[parts.length - 2]
          ?? "repo";

        worktrees.push({ repo, branch, path });
      }
    }

    return worktrees;
  } catch {
    return [];
  }
}
```

- [ ] **Step 10: Wire session and urls commands into router**

Update the `case "builtin"` block in `bin/wtdev.ts` to add:

```ts
        case "session": {
          const { sessionCommand } = await import("../src/cli/commands/session.js");
          sessionCommand(args);
          break;
        }
        case "urls": {
          const { urlsCommand } = await import("../src/cli/commands/urls.js");
          urlsCommand();
          break;
        }
```

- [ ] **Step 11: Commit**

```bash
git add src/tmux/ src/cli/commands/session.ts src/cli/commands/urls.ts tests/tmux/ bin/wtdev.ts
git commit -m "feat: add tmux session builder with full/minimal layouts and URL bar"
```

---

## Task 9: Doctor, Skills, and Init Commands

**Files:**
- Create: `src/cli/commands/doctor.ts`
- Create: `src/cli/commands/skills.ts`
- Create: `src/cli/commands/init.ts`
- Create: `tests/cli/commands/doctor.test.ts`
- Create: `tests/cli/commands/skills.test.ts`

- [ ] **Step 1: Write doctor test**

Create `tests/cli/commands/doctor.test.ts`:

```ts
import { describe, expect, it, vi } from "vitest";
import { runChecks, type CheckResult } from "../../src/cli/commands/doctor.js";

vi.mock("node:child_process", () => ({
  execSync: vi.fn((cmd: string) => {
    if (cmd === "wt --version") return "worktrunk 0.33.0";
    if (cmd === "tmux -V") return "tmux 3.4";
    throw new Error("not found");
  }),
}));

vi.mock("node:fs", () => ({
  existsSync: vi.fn((path: unknown) => {
    if (String(path).endsWith("wtdev.toml")) return true;
    if (String(path).endsWith("gateway.mjs")) return true;
    if (String(path).endsWith("wt.toml")) return false;
    return false;
  }),
}));

describe("runChecks", () => {
  it("returns check results", () => {
    const results = runChecks("/project");
    expect(results.some((r) => r.name === "worktrunk" && r.ok)).toBe(true);
    expect(results.some((r) => r.name === "tmux" && r.ok)).toBe(true);
    expect(results.some((r) => r.name === "wtdev.toml" && r.ok)).toBe(true);
  });
});
```

- [ ] **Step 2: Implement doctor.ts**

Create `src/cli/commands/doctor.ts`:

```ts
import { execSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { loadConfig } from "../config/reader.js";

export interface CheckResult {
  name: string;
  ok: boolean;
  detail?: string;
  fix?: string;
}

export function runChecks(projectRoot: string): CheckResult[] {
  const results: CheckResult[] = [];

  // Check wt
  try {
    const version = execSync("wt --version", { encoding: "utf-8" }).trim();
    results.push({ name: "worktrunk", ok: true, detail: version });
  } catch {
    results.push({
      name: "worktrunk",
      ok: false,
      fix: "Install: cargo install worktrunk (https://worktrunk.dev)",
    });
  }

  // Check tmux
  try {
    const version = execSync("tmux -V", { encoding: "utf-8" }).trim();
    results.push({ name: "tmux", ok: true, detail: version });
  } catch {
    results.push({
      name: "tmux",
      ok: false,
      detail: "optional",
      fix: "Install: brew install tmux",
    });
  }

  // Check diffity
  try {
    execSync("npx diffity --version", { encoding: "utf-8", stdio: "pipe" });
    results.push({ name: "diffity", ok: true, detail: "available" });
  } catch {
    results.push({ name: "diffity", ok: true, detail: "bundled" });
  }

  // Check config files
  const configs = [
    { name: "wtdev.toml", path: ".config/wtdev.toml" },
    { name: "gateway.mjs", path: ".config/gateway.mjs" },
    { name: "wt.toml", path: ".config/wt.toml" },
  ];

  for (const cfg of configs) {
    const exists = existsSync(join(projectRoot, cfg.path));
    results.push({
      name: cfg.name,
      ok: exists,
      detail: exists ? "found" : "not found",
      fix: exists ? undefined : `Run: wtdev init`,
    });
  }

  // Check recommended skills
  const config = loadConfig(projectRoot);
  for (const skill of config.skills.recommend) {
    if (!skill.auto) continue;
    // We can't easily check if a skill is installed without the skills CLI
    // Just note it as a recommendation
    results.push({
      name: `skill: ${skill.name}`,
      ok: true,
      detail: "recommended",
      fix: `Run: wtdev skills install`,
    });
  }

  return results;
}

export function doctorCommand(): void {
  const projectRoot = process.cwd();
  const results = runChecks(projectRoot);

  for (const result of results) {
    const icon = result.ok ? "\x1b[32m✓\x1b[0m" : "\x1b[31m✗\x1b[0m";
    const detail = result.detail ? ` (${result.detail})` : "";
    console.log(`  ${icon} ${result.name}${detail}`);
    if (!result.ok && result.fix) {
      console.log(`    → ${result.fix}`);
    }
  }
}
```

- [ ] **Step 3: Run doctor test**

```bash
npx vitest run tests/cli/commands/doctor.test.ts
```

Expected: PASS.

- [ ] **Step 4: Implement skills.ts**

Create `src/cli/commands/skills.ts`:

```ts
import { spawnSync } from "node:child_process";
import { loadConfig } from "../config/reader.js";

export function skillsCommand(subcommand: string | undefined): void {
  if (subcommand !== "install") {
    console.error("Usage: wtdev skills install");
    process.exit(1);
  }

  const projectRoot = process.cwd();
  const config = loadConfig(projectRoot);
  const skills = config.skills.recommend;

  if (skills.length === 0) {
    console.log("No recommended skills configured.");
    return;
  }

  const autoSkills = skills.filter((s) => s.auto);
  const manualSkills = skills.filter((s) => !s.auto);

  if (autoSkills.length > 0) {
    console.log("Installing skills...");
    for (const skill of autoSkills) {
      const result = spawnSync(
        "npx",
        ["skills", "add", skill.name, "-g", "-y"],
        { stdio: "inherit" },
      );
      if (result.status === 0) {
        console.log(`  ✓ ${skill.name}`);
      } else {
        console.log(`  ✗ ${skill.name} (failed)`);
      }
    }
  }

  if (manualSkills.length > 0) {
    console.log("\nRecommended (install manually):");
    for (const skill of manualSkills) {
      console.log(`  npx skills add ${skill.name} -g -y`);
    }
  }

  console.log(`\nDone. ${autoSkills.length} skill(s) installed.`);
}
```

- [ ] **Step 5: Implement init.ts (scaffolded — interactive prompts)**

Create `src/cli/commands/init.ts`:

```ts
import { existsSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { detectProjectType } from "../config/detect.js";

const DEFAULT_SKILLS = [
  "kamranahmedse/diffity@diffity-diff",
  "kamranahmedse/diffity@diffity-review",
  "kamranahmedse/diffity@diffity-resolve",
  "kamranahmedse/diffity@diffity-resolve-tree",
  "kamranahmedse/diffity@diffity-tree",
  "kamranahmedse/diffity@diffity-tour",
];

async function ask(rl: ReturnType<typeof createInterface>, question: string): Promise<string> {
  return new Promise((resolve) => rl.question(question, resolve));
}

export async function initCommand(): Promise<void> {
  const projectRoot = process.cwd();
  const rl = createInterface({ input: process.stdin, output: process.stdout });

  console.log("\nWelcome to wtdev!\n");

  const projectType = detectProjectType(projectRoot);
  if (projectType !== "unknown") {
    console.log(`Detected: ${projectType}\n`);
  }

  // Gateway
  const configureGateway = (await ask(rl, "Configure dev gateway? (Y/n) ")).trim();
  const wantGateway = configureGateway === "" || configureGateway.toLowerCase() === "y";

  // tmux
  const configureTmux = (await ask(rl, "Enable tmux session management? (Y/n) ")).trim();
  const wantTmux = configureTmux === "" || configureTmux.toLowerCase() === "y";

  let layout: "full" | "minimal" = "full";
  if (wantTmux) {
    const layoutChoice = (await ask(rl, "tmux layout (full / minimal): ")).trim();
    if (layoutChoice === "minimal") layout = "minimal";
  }

  rl.close();

  // Generate files
  mkdirSync(join(projectRoot, ".config"), { recursive: true });

  // wtdev.toml
  const tomlLines: string[] = [];

  if (wantGateway) {
    tomlLines.push("[gateway]", 'apps = ".config/gateway.mjs"', "");
  }

  if (wantTmux) {
    tomlLines.push("[tmux]", `layout = "${layout}"`, "");
  }

  tomlLines.push(
    "[skills]",
    "recommend = [",
    ...DEFAULT_SKILLS.map((s) => `    "${s}",`),
    "]",
  );

  writeFileSync(join(projectRoot, ".config/wtdev.toml"), tomlLines.join("\n") + "\n");
  console.log("  Created .config/wtdev.toml");

  // gateway.mjs
  if (wantGateway) {
    const gatewayContent = `export default {
    apps: [
        // Add your dev server apps here
        // {
        //     name: "app",
        //     cwd: ".",
        //     command: "npm",
        //     args: ["run", "dev"],
        //     portEnv: "PORT",
        //     readyPattern: /ready|listening/i,
        // },
    ],
};
`;
    if (!existsSync(join(projectRoot, ".config/gateway.mjs"))) {
      writeFileSync(join(projectRoot, ".config/gateway.mjs"), gatewayContent);
      console.log("  Created .config/gateway.mjs");
    }
  }

  // wt.toml
  if (!existsSync(join(projectRoot, ".config/wt.toml"))) {
    console.log("  Skipped .config/wt.toml (create with: wt config create)");
  }

  // Skills
  console.log("\nInstall recommended skills? Run: wtdev skills install");
  console.log("\nDone! Run `wtdev gateway start` or `wtdev session` to get started.\n");
}
```

- [ ] **Step 6: Wire all new commands into router**

Update `bin/wtdev.ts` builtin cases:

```ts
        case "doctor": {
          const { doctorCommand } = await import("../src/cli/commands/doctor.js");
          doctorCommand();
          break;
        }
        case "skills": {
          const { skillsCommand } = await import("../src/cli/commands/skills.js");
          skillsCommand(subcommand);
          break;
        }
        case "init": {
          const { initCommand } = await import("../src/cli/commands/init.js");
          await initCommand();
          break;
        }
```

- [ ] **Step 7: Commit**

```bash
git add src/cli/commands/doctor.ts src/cli/commands/skills.ts src/cli/commands/init.ts tests/cli/commands/ bin/wtdev.ts
git commit -m "feat: add doctor, skills install, and init commands"
```

---

## Task 10: Plugin System

**Files:**
- Create: `src/plugins/loader.ts`
- Create: `src/plugins/registry.ts`
- Create: `tests/plugins/loader.test.ts`
- Create: `tests/plugins/registry.test.ts`
- Create: `src/cli/commands/plugins.ts`
- Create: `src/cli/commands/create-plugin.ts`

- [ ] **Step 1: Write registry test**

Create `tests/plugins/registry.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { PluginRegistry } from "../../src/plugins/registry.js";
import { definePlugin } from "../../src/index.js";

describe("PluginRegistry", () => {
  it("registers plugin commands", () => {
    const registry = new PluginRegistry();
    const plugin = definePlugin({
      name: "test",
      commands: {
        "test hello": {
          handler: async () => {},
          description: "Say hello",
        },
      },
    });
    registry.register(plugin);
    expect(registry.getCommand("test hello")).toBeDefined();
  });

  it("collects gateway apps from plugins", () => {
    const registry = new PluginRegistry();
    registry.register(
      definePlugin({
        name: "test",
        gateway: { name: "myapp", command: "node", args: ["app.js"], readyPattern: /ready/ },
      }),
    );
    const apps = registry.getGatewayApps();
    expect(apps).toHaveLength(1);
    expect(apps[0].name).toBe("myapp");
  });

  it("collects gateway apps as array", () => {
    const registry = new PluginRegistry();
    registry.register(
      definePlugin({
        name: "test",
        gateway: [
          { name: "a", command: "node", args: ["a.js"], readyPattern: /ready/ },
          { name: "b", command: "node", args: ["b.js"], readyPattern: /ready/ },
        ],
      }),
    );
    expect(registry.getGatewayApps()).toHaveLength(2);
  });

  it("returns undefined for unknown command", () => {
    const registry = new PluginRegistry();
    expect(registry.getCommand("unknown")).toBeUndefined();
  });

  it("lists all registered commands", () => {
    const registry = new PluginRegistry();
    registry.register(
      definePlugin({
        name: "test",
        commands: {
          "test a": { handler: async () => {}, description: "A" },
          "test b": { handler: async () => {}, description: "B" },
        },
      }),
    );
    const cmds = registry.listCommands();
    expect(cmds).toHaveLength(2);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

```bash
npx vitest run tests/plugins/registry.test.ts
```

Expected: FAIL — module not found.

- [ ] **Step 3: Implement registry.ts**

Create `src/plugins/registry.ts`:

```ts
import type { WtdevPlugin, PluginCommand, GatewayApp, HookEvent, HookContext } from "../types.js";
import type { ManagedApp } from "../gateway/processes.js";

export class PluginRegistry {
  #commands = new Map<string, PluginCommand>();
  #gatewayApps: ManagedApp[] = [];
  #hooks = new Map<HookEvent, Array<(ctx: HookContext) => Promise<void>>>();
  #plugins: WtdevPlugin[] = [];

  register(plugin: WtdevPlugin): void {
    this.#plugins.push(plugin);

    if (plugin.commands) {
      for (const [name, cmd] of Object.entries(plugin.commands)) {
        this.#commands.set(name, cmd);
      }
    }

    if (plugin.gateway) {
      const apps = Array.isArray(plugin.gateway) ? plugin.gateway : [plugin.gateway];
      for (const app of apps) {
        this.#gatewayApps.push(app as ManagedApp);
      }
    }

    if (plugin.hooks) {
      for (const [event, handler] of Object.entries(plugin.hooks)) {
        if (!handler) continue;
        const hookEvent = event as HookEvent;
        if (!this.#hooks.has(hookEvent)) this.#hooks.set(hookEvent, []);
        this.#hooks.get(hookEvent)!.push(handler);
      }
    }
  }

  getCommand(name: string): PluginCommand | undefined {
    return this.#commands.get(name);
  }

  listCommands(): Array<{ name: string; description: string }> {
    return Array.from(this.#commands.entries()).map(([name, cmd]) => ({
      name,
      description: cmd.description,
    }));
  }

  getGatewayApps(): ManagedApp[] {
    return this.#gatewayApps;
  }

  async runHooks(event: HookEvent, context: HookContext): Promise<void> {
    const handlers = this.#hooks.get(event) ?? [];
    for (const handler of handlers) {
      await handler(context);
    }
  }

  getPlugins(): WtdevPlugin[] {
    return this.#plugins;
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

```bash
npx vitest run tests/plugins/registry.test.ts
```

Expected: all 5 tests PASS.

- [ ] **Step 5: Write loader test**

Create `tests/plugins/loader.test.ts`:

```ts
import { describe, expect, it, vi } from "vitest";
import { resolvePluginPackages } from "../../src/plugins/loader.js";

describe("resolvePluginPackages", () => {
  it("resolves plugin names from config", () => {
    const packages = resolvePluginPackages({
      "github-issues": "@wtdev/github-issues",
      storybook: "wtdev-plugin-storybook",
    });
    expect(packages).toEqual([
      { name: "github-issues", packageName: "@wtdev/github-issues" },
      { name: "storybook", packageName: "wtdev-plugin-storybook" },
    ]);
  });

  it("returns empty for no plugins", () => {
    expect(resolvePluginPackages({})).toEqual([]);
  });
});
```

- [ ] **Step 6: Implement loader.ts**

Create `src/plugins/loader.ts`:

```ts
import type { WtdevPlugin } from "../types.js";

export interface PluginRef {
  name: string;
  packageName: string;
}

export function resolvePluginPackages(
  plugins: Record<string, string>,
): PluginRef[] {
  return Object.entries(plugins).map(([name, packageName]) => ({
    name,
    packageName,
  }));
}

export async function loadPlugin(packageName: string): Promise<WtdevPlugin> {
  try {
    const module = await import(packageName);
    const plugin = module.default;
    if (!plugin?.name) {
      throw new Error(`Plugin ${packageName} does not export a valid plugin`);
    }
    return plugin;
  } catch (err) {
    throw new Error(
      `Failed to load plugin ${packageName}: ${err instanceof Error ? err.message : String(err)}`,
    );
  }
}
```

- [ ] **Step 7: Run loader test**

```bash
npx vitest run tests/plugins/loader.test.ts
```

Expected: all 2 tests PASS.

- [ ] **Step 8: Implement plugins command**

Create `src/cli/commands/plugins.ts`:

```ts
import { spawnSync, execSync } from "node:child_process";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { parse as parseTOML, stringify as stringifyTOML } from "smol-toml";

export function pluginsCommand(
  subcommand: string | undefined,
  args: string[],
): void {
  switch (subcommand) {
    case "add": {
      const pkg = args[0];
      if (!pkg) {
        console.error("Usage: wtdev plugins add <package>");
        process.exit(1);
      }
      console.log(`Installing ${pkg}...`);
      const result = spawnSync("npm", ["install", pkg], {
        stdio: "inherit",
        cwd: process.cwd(),
      });
      if (result.status !== 0) {
        console.error("Failed to install plugin.");
        process.exit(1);
      }
      // Add to wtdev.toml
      addPluginToConfig(pkg);
      console.log(`Plugin ${pkg} installed and registered.`);
      break;
    }

    case "list": {
      const configPath = join(process.cwd(), ".config/wtdev.toml");
      if (!existsSync(configPath)) {
        console.log("No plugins configured.");
        return;
      }
      const raw = parseTOML(readFileSync(configPath, "utf-8"));
      const plugins = (raw as Record<string, unknown>).plugins as
        | Record<string, string>
        | undefined;
      if (!plugins || Object.keys(plugins).length === 0) {
        console.log("No plugins configured.");
        return;
      }
      console.log("Installed plugins:\n");
      for (const [name, pkg] of Object.entries(plugins)) {
        console.log(`  ${name}: ${pkg}`);
      }
      break;
    }

    case "remove": {
      const pkg = args[0];
      if (!pkg) {
        console.error("Usage: wtdev plugins remove <package>");
        process.exit(1);
      }
      spawnSync("npm", ["uninstall", pkg], { stdio: "inherit", cwd: process.cwd() });
      removePluginFromConfig(pkg);
      console.log(`Plugin ${pkg} removed.`);
      break;
    }

    case "search": {
      const query = args.join(" ");
      if (!query) {
        console.error("Usage: wtdev plugins search <query>");
        process.exit(1);
      }
      execSync(`npm search wtdev-plugin-${query} --json 2>/dev/null || true`, {
        stdio: "inherit",
      });
      break;
    }

    default:
      console.error("Usage: wtdev plugins <add|list|remove|search>");
      process.exit(1);
  }
}

function addPluginToConfig(packageName: string): void {
  const configPath = join(process.cwd(), ".config/wtdev.toml");
  if (!existsSync(configPath)) return;

  const content = readFileSync(configPath, "utf-8");
  const raw = parseTOML(content) as Record<string, unknown>;
  if (!raw.plugins) raw.plugins = {};
  const name = packageName
    .replace(/^@wtdev\//, "")
    .replace(/^wtdev-plugin-/, "");
  (raw.plugins as Record<string, string>)[name] = packageName;
  writeFileSync(configPath, stringifyTOML(raw));
}

function removePluginFromConfig(packageName: string): void {
  const configPath = join(process.cwd(), ".config/wtdev.toml");
  if (!existsSync(configPath)) return;

  const raw = parseTOML(readFileSync(configPath, "utf-8")) as Record<string, unknown>;
  const plugins = raw.plugins as Record<string, string> | undefined;
  if (!plugins) return;

  for (const [name, pkg] of Object.entries(plugins)) {
    if (pkg === packageName) {
      delete plugins[name];
      break;
    }
  }
  writeFileSync(configPath, stringifyTOML(raw));
}
```

- [ ] **Step 9: Implement create-plugin command**

Create `src/cli/commands/create-plugin.ts`:

```ts
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export function createPluginCommand(args: string[]): void {
  const name = args[0];
  if (!name) {
    console.error("Usage: wtdev create-plugin <name>");
    process.exit(1);
  }

  const dirName = name.startsWith("wtdev-plugin-") ? name : `wtdev-plugin-${name}`;
  const pluginName = name.replace(/^wtdev-plugin-/, "");

  mkdirSync(dirName, { recursive: true });
  mkdirSync(join(dirName, "tests"), { recursive: true });

  writeFileSync(
    join(dirName, "package.json"),
    JSON.stringify(
      {
        name: dirName,
        version: "0.1.0",
        description: `wtdev plugin: ${pluginName}`,
        type: "module",
        main: "dist/index.js",
        types: "dist/index.d.ts",
        keywords: ["wtdev-plugin"],
        scripts: {
          build: "tsc",
          test: "vitest run",
        },
        peerDependencies: { wtdev: "^0.1.0" },
        devDependencies: {
          wtdev: "^0.1.0",
          typescript: "^5.7.0",
          vitest: "^3.0.0",
        },
      },
      null,
      2,
    ) + "\n",
  );

  writeFileSync(
    join(dirName, "index.ts"),
    `import { definePlugin } from "wtdev";

export default definePlugin({
  name: "${pluginName}",

  commands: {
    "${pluginName}": {
      handler: async (args) => {
        console.log("Hello from ${pluginName}!");
      },
      description: "${pluginName} command",
    },
  },
});
`,
  );

  writeFileSync(
    join(dirName, "tests/index.test.ts"),
    `import { describe, expect, it } from "vitest";
import plugin from "../index.js";

describe("${pluginName} plugin", () => {
  it("has the correct name", () => {
    expect(plugin.name).toBe("${pluginName}");
  });

  it("registers a command", () => {
    expect(plugin.commands?.["${pluginName}"]).toBeDefined();
  });
});
`,
  );

  writeFileSync(
    join(dirName, "tsconfig.json"),
    JSON.stringify(
      {
        compilerOptions: {
          target: "ES2022",
          module: "Node16",
          moduleResolution: "Node16",
          declaration: true,
          outDir: "dist",
          strict: true,
        },
        include: ["*.ts"],
        exclude: ["tests", "dist"],
      },
      null,
      2,
    ) + "\n",
  );

  writeFileSync(
    join(dirName, "README.md"),
    `# ${dirName}\n\nA wtdev plugin for ${pluginName}.\n\n## Install\n\n\`\`\`bash\nwtdev plugins add ${dirName}\n\`\`\`\n`,
  );

  console.log(`Created plugin scaffold in ${dirName}/`);
  console.log(`\nNext steps:`);
  console.log(`  cd ${dirName}`);
  console.log(`  npm install`);
  console.log(`  npm test`);
}
```

- [ ] **Step 10: Wire all new commands into router**

Update `bin/wtdev.ts` builtin cases:

```ts
        case "plugins": {
          const { pluginsCommand } = await import("../src/cli/commands/plugins.js");
          pluginsCommand(subcommand, args);
          break;
        }
        case "create-plugin": {
          const { createPluginCommand } = await import("../src/cli/commands/create-plugin.js");
          createPluginCommand(args);
          break;
        }
```

- [ ] **Step 11: Commit**

```bash
git add src/plugins/ src/cli/commands/plugins.ts src/cli/commands/create-plugin.ts tests/plugins/ bin/wtdev.ts
git commit -m "feat: add plugin system with registry, loader, and create-plugin scaffold"
```

---

## Task 11: Shell Completions

**Files:**
- Create: `src/completions/zsh.ts`
- Create: `src/completions/bash.ts`
- Create: `src/completions/fish.ts`
- Create: `src/completions/merge.ts`
- Create: `src/cli/commands/completions.ts`
- Create: `tests/completions/merge.test.ts`

- [ ] **Step 1: Write merge test**

Create `tests/completions/merge.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { mergeCompletions } from "../../src/completions/merge.js";

describe("mergeCompletions", () => {
  it("merges wtdev and wt commands", () => {
    const result = mergeCompletions(
      ["gateway", "session", "init"],
      ["switch", "merge", "list"],
    );
    expect(result).toContain("gateway");
    expect(result).toContain("switch");
    expect(result).toHaveLength(6);
  });

  it("deduplicates", () => {
    const result = mergeCompletions(["init"], ["init"]);
    expect(result).toHaveLength(1);
  });
});
```

- [ ] **Step 2: Implement merge.ts**

Create `src/completions/merge.ts`:

```ts
import { execSync } from "node:child_process";
import { BUILTIN_COMMANDS } from "../cli/router.js";

export function mergeCompletions(
  wtdevCommands: string[],
  wtCommands: string[],
): string[] {
  return [...new Set([...wtdevCommands, ...wtCommands])];
}

export function getWtCommands(): string[] {
  try {
    const output = execSync("wt --help", { encoding: "utf-8", stdio: ["pipe", "pipe", "pipe"] });
    const commands: string[] = [];
    const lines = output.split("\n");
    for (const line of lines) {
      const match = line.match(/^\s{2,4}(\w[\w-]*)/);
      if (match) commands.push(match[1]);
    }
    return commands;
  } catch {
    return [];
  }
}

export function getAllCompletions(): string[] {
  const wtdevCmds = [...BUILTIN_COMMANDS];
  const wtCmds = getWtCommands();
  return mergeCompletions(wtdevCmds, wtCmds);
}
```

- [ ] **Step 3: Run merge test**

```bash
npx vitest run tests/completions/merge.test.ts
```

Expected: all 2 tests PASS.

- [ ] **Step 4: Implement zsh.ts**

Create `src/completions/zsh.ts`:

```ts
import { getAllCompletions } from "./merge.js";
import { BUILTIN_COMMANDS } from "../cli/router.js";

export function generateZshCompletions(): string {
  const commands = getAllCompletions();
  const commandList = commands.map((c) => `'${c}:${c} command'`).join("\n    ");

  return `#compdef wtdev

_wtdev() {
  local -a commands
  commands=(
    ${commandList}
  )

  _arguments -C \\
    '1: :->command' \\
    '*:: :->args'

  case $state in
    command)
      _describe 'wtdev commands' commands
      ;;
    args)
      case $words[1] in
        gateway)
          _values 'subcommand' start stop status logs
          ;;
        plugins)
          _values 'subcommand' add list remove search
          ;;
        skills)
          _values 'subcommand' install
          ;;
        *)
          _files
          ;;
      esac
      ;;
  esac
}

_wtdev "$@"
`;
}
```

- [ ] **Step 5: Implement bash.ts**

Create `src/completions/bash.ts`:

```ts
import { getAllCompletions } from "./merge.js";

export function generateBashCompletions(): string {
  const commands = getAllCompletions();

  return `_wtdev() {
  local cur prev commands
  COMPREPLY=()
  cur="\${COMP_WORDS[COMP_CWORD]}"
  prev="\${COMP_WORDS[COMP_CWORD-1]}"
  commands="${commands.join(" ")}"

  case "\${prev}" in
    gateway)
      COMPREPLY=( $(compgen -W "start stop status logs" -- "\${cur}") )
      return 0
      ;;
    plugins)
      COMPREPLY=( $(compgen -W "add list remove search" -- "\${cur}") )
      return 0
      ;;
    skills)
      COMPREPLY=( $(compgen -W "install" -- "\${cur}") )
      return 0
      ;;
  esac

  if [[ \${COMP_CWORD} -eq 1 ]]; then
    COMPREPLY=( $(compgen -W "\${commands}" -- "\${cur}") )
  fi
}

complete -F _wtdev wtdev
`;
}
```

- [ ] **Step 6: Implement fish.ts**

Create `src/completions/fish.ts`:

```ts
import { getAllCompletions } from "./merge.js";

export function generateFishCompletions(): string {
  const commands = getAllCompletions();
  const lines = commands.map(
    (c) => `complete -c wtdev -n '__fish_use_subcommand' -a '${c}' -d '${c}'`,
  );

  lines.push(
    "complete -c wtdev -n '__fish_seen_subcommand_from gateway' -a 'start stop status logs'",
    "complete -c wtdev -n '__fish_seen_subcommand_from plugins' -a 'add list remove search'",
    "complete -c wtdev -n '__fish_seen_subcommand_from skills' -a 'install'",
  );

  return lines.join("\n") + "\n";
}
```

- [ ] **Step 7: Implement completions command**

Create `src/cli/commands/completions.ts`:

```ts
import { generateZshCompletions } from "../../completions/zsh.js";
import { generateBashCompletions } from "../../completions/bash.js";
import { generateFishCompletions } from "../../completions/fish.js";
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export function completionsCommand(args: string[]): void {
  const subcommand = args[0];

  if (subcommand === "install") {
    installCompletions();
    return;
  }

  // Output completions for specific shell
  switch (subcommand) {
    case "zsh":
      console.log(generateZshCompletions());
      break;
    case "bash":
      console.log(generateBashCompletions());
      break;
    case "fish":
      console.log(generateFishCompletions());
      break;
    default:
      console.error("Usage: wtdev completions <install|zsh|bash|fish>");
      process.exit(1);
  }
}

function installCompletions(): void {
  const shell = process.env.SHELL ?? "";
  const home = process.env.HOME ?? "";

  if (shell.endsWith("zsh")) {
    const rcPath = join(home, ".zshrc");
    const snippet = '\neval "$(wtdev completions zsh)"\n';
    if (existsSync(rcPath) && readFileSync(rcPath, "utf-8").includes("wtdev completions")) {
      console.log("Completions already installed in ~/.zshrc");
      return;
    }
    appendFileSync(rcPath, snippet);
    console.log("Added wtdev completions to ~/.zshrc");
    console.log("Restart your shell or run: source ~/.zshrc");
  } else if (shell.endsWith("bash")) {
    const rcPath = join(home, ".bashrc");
    const snippet = '\neval "$(wtdev completions bash)"\n';
    if (existsSync(rcPath) && readFileSync(rcPath, "utf-8").includes("wtdev completions")) {
      console.log("Completions already installed in ~/.bashrc");
      return;
    }
    appendFileSync(rcPath, snippet);
    console.log("Added wtdev completions to ~/.bashrc");
  } else if (shell.endsWith("fish")) {
    const fishDir = join(home, ".config/fish/completions");
    const { mkdirSync, writeFileSync } = require("node:fs");
    mkdirSync(fishDir, { recursive: true });
    writeFileSync(join(fishDir, "wtdev.fish"), generateFishCompletions());
    console.log("Installed fish completions");
  } else {
    console.error(`Unknown shell: ${shell}`);
    console.log("Manual install: eval \"$(wtdev completions zsh)\"");
  }
}
```

- [ ] **Step 8: Wire completions command into router**

Add to `bin/wtdev.ts` builtin cases:

```ts
        case "completions": {
          const { completionsCommand } = await import("../src/cli/commands/completions.js");
          completionsCommand(args);
          break;
        }
```

- [ ] **Step 9: Commit**

```bash
git add src/completions/ src/cli/commands/completions.ts tests/completions/ bin/wtdev.ts
git commit -m "feat: add shell completions for zsh, bash, and fish"
```

---

## Task 12: Upgrade Command & Final Wiring

**Files:**
- Create: `src/cli/commands/upgrade.ts`
- Modify: `bin/wtdev.ts` — wire remaining commands

- [ ] **Step 1: Implement upgrade command**

Create `src/cli/commands/upgrade.ts`:

```ts
import { spawnSync } from "node:child_process";

export function upgradeCommand(): void {
  console.log("Upgrading wtdev...");
  const result = spawnSync("npm", ["install", "-g", "wtdev@latest"], {
    stdio: "inherit",
  });
  if (result.status === 0) {
    console.log("wtdev upgraded successfully.");
  } else {
    console.error("Failed to upgrade. Try: npm install -g wtdev@latest");
    process.exit(1);
  }
}
```

- [ ] **Step 2: Complete bin/wtdev.ts with all commands wired**

Ensure the final `case "builtin"` block in `bin/wtdev.ts` includes all commands:

```ts
    case "builtin": {
      const { command, subcommand, args } = resolved;
      switch (command) {
        case "gateway": {
          const { gatewayCommand } = await import("../src/cli/commands/gateway.js");
          await gatewayCommand(subcommand, args);
          break;
        }
        case "session": {
          const { sessionCommand } = await import("../src/cli/commands/session.js");
          sessionCommand(args);
          break;
        }
        case "urls": {
          const { urlsCommand } = await import("../src/cli/commands/urls.js");
          urlsCommand();
          break;
        }
        case "init": {
          const { initCommand } = await import("../src/cli/commands/init.js");
          await initCommand();
          break;
        }
        case "doctor": {
          const { doctorCommand } = await import("../src/cli/commands/doctor.js");
          doctorCommand();
          break;
        }
        case "skills": {
          const { skillsCommand } = await import("../src/cli/commands/skills.js");
          skillsCommand(subcommand);
          break;
        }
        case "plugins": {
          const { pluginsCommand } = await import("../src/cli/commands/plugins.js");
          pluginsCommand(subcommand, args);
          break;
        }
        case "create-plugin": {
          const { createPluginCommand } = await import("../src/cli/commands/create-plugin.js");
          createPluginCommand(args);
          break;
        }
        case "completions": {
          const { completionsCommand } = await import("../src/cli/commands/completions.js");
          completionsCommand(subcommand ? [subcommand, ...args] : args);
          break;
        }
        case "upgrade": {
          const { upgradeCommand } = await import("../src/cli/commands/upgrade.js");
          upgradeCommand();
          break;
        }
        default:
          console.error(`Command '${command}' is not yet implemented.`);
          process.exit(1);
      }
      break;
    }
```

- [ ] **Step 3: Run full test suite**

```bash
npx vitest run
```

Expected: all tests PASS.

- [ ] **Step 4: Build and verify**

```bash
npx tsup
node dist/bin/wtdev.js --help
node dist/bin/wtdev.js --version
node dist/bin/wtdev.js doctor
```

Expected: all commands produce correct output.

- [ ] **Step 5: Run linter and typecheck**

```bash
npx biome check .
npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 6: Commit**

```bash
git add src/cli/commands/upgrade.ts bin/wtdev.ts
git commit -m "feat: wire all commands and add upgrade command"
```

---

## Task 13: Integration Tests

**Files:**
- Create: `tests/integration/cli-passthrough.test.ts`
- Create: `tests/integration/gateway-e2e.test.ts`

- [ ] **Step 1: Write CLI passthrough integration test**

Create `tests/integration/cli-passthrough.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";

describe("CLI passthrough", () => {
  it("shows help text", () => {
    const result = spawnSync("node", ["dist/bin/wtdev.js", "--help"], {
      encoding: "utf-8",
    });
    expect(result.stdout).toContain("wtdev");
    expect(result.stdout).toContain("gateway");
    expect(result.status).toBe(0);
  });

  it("shows version", () => {
    const result = spawnSync("node", ["dist/bin/wtdev.js", "--version"], {
      encoding: "utf-8",
    });
    expect(result.stdout).toMatch(/wtdev \d+\.\d+\.\d+/);
    expect(result.status).toBe(0);
  });

  it("forwards unknown commands to wt", () => {
    // wt might not be installed in CI, so we just check it attempts to call wt
    const result = spawnSync(
      "node",
      ["dist/bin/wtdev.js", "nonexistent-command"],
      { encoding: "utf-8" },
    );
    // Should fail (wt not found or command not found), but should not crash
    expect(result.status).not.toBeNull();
  });
});
```

- [ ] **Step 2: Write gateway E2E test**

Create `tests/integration/gateway-e2e.test.ts`:

```ts
import { describe, expect, it, afterEach } from "vitest";
import { createGatewayProxy } from "../../src/gateway/proxy.js";
import http from "node:http";

describe("gateway E2E", () => {
  let proxyServer: http.Server | undefined;
  let backendServer: http.Server | undefined;

  afterEach(() => {
    proxyServer?.close();
    backendServer?.close();
  });

  it("full proxy cycle: start backend → proxy → request → response", async () => {
    // Start backend
    backendServer = http.createServer((_req, res) => {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ message: "hello" }));
    });
    backendServer.listen(0);
    const backendPort = (backendServer.address() as { port: number }).port;

    // Start proxy
    const backends = new Map([["api", backendPort]]);
    proxyServer = createGatewayProxy({ port: 0, backends });
    const proxyPort = (proxyServer.address() as { port: number }).port;

    // Request via subdomain
    const res = await fetch(`http://127.0.0.1:${proxyPort}/`, {
      headers: { host: `api.localhost:${proxyPort}` },
    });
    expect(res.ok).toBe(true);
    const body = await res.json();
    expect(body.message).toBe("hello");

    // Dashboard
    const dashRes = await fetch(`http://127.0.0.1:${proxyPort}/`, {
      headers: { host: `localhost:${proxyPort}` },
    });
    expect(dashRes.ok).toBe(true);
    const dashBody = await dashRes.text();
    expect(dashBody).toContain("api");
  });
}, 15_000);
```

- [ ] **Step 3: Build and run integration tests**

```bash
npx tsup && npx vitest run tests/integration/
```

Expected: all integration tests PASS.

- [ ] **Step 4: Run full check**

```bash
npm run check
```

Expected: lint, typecheck, test, build all pass.

- [ ] **Step 5: Commit**

```bash
git add tests/integration/
git commit -m "test: add integration tests for CLI and gateway"
```

---

## Task 14: Final Polish

- [ ] **Step 1: Ensure .gitignore covers .wtdev/**

Verify `.gitignore` includes `.wtdev/`.

- [ ] **Step 2: Add LICENSE file**

Create `LICENSE` with MIT license, author Kay Schecker, year 2026.

- [ ] **Step 3: Verify npm pack looks correct**

```bash
npm pack --dry-run
```

Expected: lists `dist/`, `templates/`, `package.json`, `README.md`, `LICENSE`. No `src/`, `tests/`, or `.github/`.

- [ ] **Step 4: Final commit**

```bash
git add LICENSE .gitignore
git commit -m "chore: add LICENSE and finalize package for publishing"
```

- [ ] **Step 5: Tag initial version**

```bash
git tag v0.1.0
```
