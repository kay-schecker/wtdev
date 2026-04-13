# wtdev — Design Specification

## Overview

wtdev is a CLI tool that wraps [Worktrunk](https://worktrunk.dev) (`wt`) and extends it with dev environment features: a local reverse proxy gateway with subdomain routing, tmux session management, a plugin system, and shell completions.

It is a **transparent proxy** — all unknown commands pass through to `wt` unchanged. wtdev adds its own commands on top without modifying Worktrunk's behavior.

**Target audience:** Any developer using Worktrunk for git worktree management who wants integrated dev server orchestration and session management.

## CLI Architecture

```
wtdev [command] [args...]
  │
  ├── Own Commands
  │   ├── wtdev init              Interactive project setup
  │   ├── wtdev gateway start     Start dev gateway proxy
  │   ├── wtdev gateway stop      Stop dev gateway
  │   ├── wtdev gateway status    Show URLs + process status
  │   ├── wtdev gateway logs [app] Tail app logs
  │   ├── wtdev session           Start/reattach tmux session
  │   ├── wtdev session --detach  Start in background
  │   ├── wtdev urls              Show active dev URLs
  │   ├── wtdev skills install    Install recommended skills
  │   ├── wtdev plugins add <pkg> Install a plugin
  │   ├── wtdev plugins list      List installed plugins
  │   ├── wtdev plugins remove    Remove a plugin
  │   ├── wtdev create-plugin     Scaffold a new plugin project
  │   ├── wtdev completions       Install shell completions
  │   ├── wtdev doctor            Check setup health
  │   └── wtdev upgrade           Update wtdev + bundled deps
  │
  └── Everything else → spawns `wt` with identical args
      wtdev switch --create foo  →  wt switch --create foo
      wtdev merge                →  wt merge
      wtdev list                 →  wt list
```

### Command Routing

1. Check if command matches a wtdev own command → execute it
2. Otherwise → spawn `wt` with all args passed through unchanged
3. Exit code from `wt` is forwarded as wtdev's exit code

### Shell Completions

wtdev generates completions that merge its own commands with Worktrunk's:

- Parse `wt --help` output to discover wt commands and flags
- Combine with wtdev's own commands and flags
- Dynamically offer active worktree names as arguments for `switch`
- Support zsh, bash, and fish

```bash
wtdev completions install       # adds to shell rc file
eval "$(wtdev completions zsh)" # or manually
```

## Configuration

### User Config (`~/.config/wtdev/config.toml`) — optional

Personal preferences, only for overriding defaults:

```toml
[tmux]
layout = "full"
```

### Project Config (`<repo>/.config/wtdev.toml`)

```toml
[gateway]
apps = ".config/gateway.mjs"      # path to app definitions

[gateway.builtins]
diffity = true                     # default: true
diffity-base = "main"              # default: "main"

[tmux]                             # section present = tmux enabled
layout = "full"                    # "full" | "minimal"
dev-command = "npm run dev"        # override auto-detection

[plugins]
github-issues = "@wtdev/github-issues"

[skills]
recommend = [
    "steipete/clawdis@tmux",                                      # auto = true (default)
    { name = "anthropics/skills@frontend-design", auto = false },  # recommendation only
]
```

### Config Resolution

1. Project config overrides user config
2. Missing values use sensible defaults
3. `[tmux]` section absent = tmux disabled (no explicit `enabled` flag)

### Gateway App Definitions (`.config/gateway.mjs`)

```js
export default {
    apps: [
        {
            name: "portal",
            cwd: "apps/portal",
            command: "pnpm",
            args: ["dev"],
            portEnv: "PORT",
            readyPattern: /ready in|VITE/i,
        },
    ],
};
```

### Dev Command Auto-Detection

When `dev-command` is not set in tmux config, wtdev detects:

1. `package.json` with `scripts.dev` + `pnpm-workspace.yaml` → `pnpm dev`
2. `package.json` with `scripts.dev` → `npm run dev`
3. `Makefile` with `dev` target → `make dev`
4. Otherwise → pane stays as empty shell

## Dev Gateway

The gateway is a local reverse proxy that routes subdomain requests to dev server processes.

### How It Works

```
Built-in Apps (always active)     Project Apps (.config/gateway.mjs)
┌────────────────────────┐        ┌────────────────────────┐
│ diffity                │   +    │ portal                 │
│ (plugins can add more) │        │ website                │
└────────────────────────┘        │ api                    │
                                  └────────────────────────┘
                                         ↓
                            ┌────────────────────────────┐
                            │   Reverse Proxy             │
                            │   diffity.localhost:PORT    │
                            │   portal.localhost:PORT     │
                            │   website.localhost:PORT    │
                            │   api.localhost:PORT        │
                            │                             │
                            │   localhost:PORT → Dashboard │
                            └────────────────────────────┘
```

### Commands

```bash
wtdev gateway start [--port <port>] [--apps portal,diff]
wtdev gateway stop
wtdev gateway status
wtdev gateway logs [app-name]
```

### Port Resolution

1. `--port` flag → use that
2. Worktrunk's `hash_port` (branch-deterministic) if in a worktree context
3. Otherwise → pick a free port via `get-port`

### Process Management

Built on [concurrently](https://github.com/open-cli-tools/concurrently) (14.5M weekly downloads) as the process orchestration layer. concurrently provides:

- Multi-process spawning with per-process `cwd`, `env`, `name`
- Auto-restart with configurable retries and exponential backoff
- Graceful shutdown via `tree-kill` with `killTimeout` (SIGTERM → wait → SIGKILL)
- Per-command `stdout`/`stderr` as RxJS Subjects

wtdev adds a thin wrapper (~50 lines) on top:

- **Readiness detection**: subscribes to `command.stdout`, matches against the app's `readyPattern` regex
- **Dynamic port assignment**: allocates free ports via `get-port`, injects into process `env`/`args`
- **Log files**: pipes stdout/stderr to `.wtdev/logs/{app-name}.log`
- **State tracking**: maps concurrently's command state + readiness into `starting → ready → crashed`
- **Port registry**: writes `.wtdev/gateway.env` with all port assignments

### WebSocket Support

The proxy handles WebSocket upgrades for HMR (Hot Module Replacement). Subdomain routing applies to WebSocket connections identically.

### Dashboard

`localhost:PORT` (no subdomain) serves an HTML dashboard showing all active apps with their URLs and status (starting/ready/crashed).

### Runtime Data

```
.wtdev/
  gateway.pid              # Gateway process PID
  gateway.env              # Port registry (GATEWAY_PORT=..., PORTAL_PORT=...)
  logs/
    portal.log
    diffity.log
```

## tmux Session Builder

### Opt-in

tmux is enabled when a `[tmux]` section exists in the project or user config. No `[tmux]` section = no tmux. If tmux is not installed, `wtdev session` shows a clear error.

### Behavior

`wtdev session` creates one tmux window per active worktree (discovered via `wt list`).

```bash
wtdev session              # start/reattach
wtdev session --detach     # start in background
```

### Layouts

**`full` (default):**
```
┌──────────────────────────────┬─────────────────────┐
│                              │                     │
│   Claude Code                │   Shell             │
│   claude -n "repo:branch"    │                     │
│                              ├─────────────────────┤
│                              │                     │
│                              │   Dev (npm run dev)  │
│                              │                     │
├──────────────────────────────┴─────────────────────┤
│ 🔗 portal.localhost:51234  diff.localhost:51234     │
└────────────────────────────────────────────────────┘
```

**`minimal`:**
```
┌──────────────────────────────┬─────────────────────┐
│                              │                     │
│   Claude Code                │   Shell             │
│                              │                     │
└──────────────────────────────┴─────────────────────┘
```

### Window Naming

Windows are named `{repo}:{branch}` — e.g., `platform:billing`, `web:main`.

### URL Bar

The bottom pane reads `.wtdev/gateway.env` and displays active URLs. Refreshes every 5 seconds. Shows "No dev servers running" when no gateway is active.

## Plugin System

Plugins extend wtdev with additional commands, gateway apps, and lifecycle hooks.

### Installation

```bash
wtdev plugins add @wtdev/github-issues    # install
wtdev plugins list                         # list installed
wtdev plugins remove @wtdev/github-issues  # remove
```

### Plugin Contract

```ts
import { definePlugin } from "wtdev";

export default definePlugin({
    name: "github-issues",

    // CLI commands (optional)
    commands: {
        "issues list": {
            handler: async (args) => { /* ... */ },
            description: "List GitHub issues",
            completions: () => ["--state=open", "--state=closed"],
        },
        "issues create": {
            handler: async (args) => { /* ... */ },
            description: "Create a GitHub issue",
        },
    },

    // Gateway app (optional)
    gateway: {
        name: "issues",
        command: "node",
        args: ["dashboard.mjs"],
        portEnv: "PORT",
        readyPattern: /listening/i,
    },

    // Lifecycle hooks (optional)
    hooks: {
        "post-switch": async (context) => { /* ... */ },
        "post-merge": async (context) => { /* ... */ },
    },

    // Called during `wtdev init` if plugin is active (optional)
    setup: async (context) => { /* ... */ },
});
```

### Plugin API

A plugin can provide any combination of:

- **Commands**: registered as `wtdev {command}`, included in shell completions
- **Gateway apps**: merged into the gateway alongside built-ins and project apps
- **Hooks**: run at worktree lifecycle events (same hook points as Worktrunk)
- **Setup**: interactive configuration during `wtdev init`

### Naming Convention

- Official: `@wtdev/*`
- Community: `wtdev-plugin-*`
- `package.json` keyword: `"wtdev-plugin"`

### Discovery

```bash
wtdev plugins search storybook   # searches npm for wtdev-plugin-* and @wtdev/*
```

### Types

Types are exported directly from the main `wtdev` package:

```ts
import { definePlugin } from "wtdev";
import type { WtdevPlugin, HookContext, GatewayApp } from "wtdev";
```

No separate types package. TypeScript resolves types via `package.json` exports:

```jsonc
{
    "exports": {
        ".": {
            "types": "./dist/index.d.ts",
            "default": "./dist/index.js"
        }
    },
    "types": "./dist/index.d.ts"
}
```

### Scaffolding

```bash
wtdev create-plugin my-plugin
```

Generates a plugin project with `index.ts`, `package.json`, README, and tests.

### Built-in as Plugin

Diffity is implemented as a built-in plugin using the same `definePlugin` API. This validates the plugin contract and allows users to disable it:

```toml
[gateway.builtins]
diffity = false
```

## Skills Integration

### `wtdev skills install`

Installs all recommended skills defined in the project config.

### Default Skills

`wtdev init` includes the [Diffity](https://diffity.dev) skills by default, enabling AI-powered code review:

| Skill | Purpose |
|-------|---------|
| `diffity-diff` | Open diff viewer in browser |
| `diffity-review` | AI reviews your diff and leaves comments |
| `diffity-resolve` | AI reads review comments and fixes code |
| `diffity-tree` | Browse and comment on files in tree view |
| `diffity-resolve-tree` | Resolve comments from tree browser |
| `diffity-tour` | Create guided code tours |

```bash
$ wtdev skills install
Installing skills...
  ✓ kamranahmedse/diffity@diffity-diff
  ✓ kamranahmedse/diffity@diffity-review
  ✓ kamranahmedse/diffity@diffity-resolve
  ✓ kamranahmedse/diffity@diffity-resolve-tree
  ✓ kamranahmedse/diffity@diffity-tree
  ✓ kamranahmedse/diffity@diffity-tour
Done. 6 skills installed.
```

### Config

```toml
[skills]
recommend = [
    # Diffity skills (included by default via wtdev init)
    "kamranahmedse/diffity@diffity-diff",
    "kamranahmedse/diffity@diffity-review",
    "kamranahmedse/diffity@diffity-resolve",
    "kamranahmedse/diffity@diffity-resolve-tree",
    "kamranahmedse/diffity@diffity-tree",
    "kamranahmedse/diffity@diffity-tour",
    # Additional project-specific skills
    "steipete/clawdis@tmux",
    { name = "anthropics/skills@frontend-design", auto = false },
]
```

String shorthand implies `auto = true`. Object form allows `auto = false` for recommendations that are only displayed but not auto-installed.

Under the hood: `npx skills add <package> -g -y` for each `auto = true` skill.

## `wtdev init`

Interactive project setup wizard:

```bash
$ wtdev init
Welcome to wtdev!

Detected: Node.js monorepo (pnpm)

? Configure dev gateway? (Y/n) Y
? Apps to proxy (auto-detected from workspace): portal, website, docs
? Enable tmux session management? (Y/n) Y
? tmux layout: (full / minimal) full

Created:
  .config/wtdev.toml
  .config/gateway.mjs
  .config/wt.toml (if not present)

? Install recommended skills? (Y/n) Y
  ✓ steipete/clawdis@tmux

Done! Run `wtdev gateway start` or `wtdev session` to get started.
```

### What `init` generates

1. `.config/wtdev.toml` — gateway config, tmux settings, skill recommendations
2. `.config/gateway.mjs` — app definitions based on detected workspace structure
3. `.config/wt.toml` — Worktrunk hooks (only if not already present)

### Detection heuristics

- `pnpm-workspace.yaml` → scan for apps/packages with `dev` scripts
- `package.json` scripts → detect available commands
- Existing `.config/wt.toml` → skip Worktrunk hook generation

## `wtdev doctor`

Health check for the development setup:

```bash
$ wtdev doctor
✓ worktrunk (wt) installed: v0.33.0
✓ tmux installed: v3.4
✓ diffity available (bundled)
✓ .config/wtdev.toml found
✓ .config/gateway.mjs found
✓ .config/wt.toml found
✗ Recommended skill not installed: steipete/clawdis@tmux
  → Run: npx skills add steipete/clawdis@tmux -g -y
```

## Bundled Dependencies

wtdev bundles these as npm dependencies:

- **worktrunk**: Worktrunk is a required peer dependency (Rust binary, installed separately via `cargo install worktrunk` or package manager). wtdev checks for it in PATH and shows a clear error with install instructions if missing.
- **diffity**: Diff viewer (used as built-in gateway app)
- **concurrently**: Process orchestration (spawn, restart, shutdown, tree-kill)
- **http-proxy**: Reverse proxy for the gateway
- **get-port**: Free port discovery

### Resolution order

- **worktrunk**: Must be in PATH (not bundled — it's a Rust binary). `wtdev doctor` checks for it.
- **diffity, http-proxy, get-port, tree-kill**: Bundled as npm dependencies. If diffity is also installed globally, the system version takes precedence.

## Project Structure

```
wtdev/
  package.json
  tsconfig.json
  vitest.config.ts
  bin/
    wtdev.ts                     # CLI entry point
  src/
    index.ts                     # Public API (definePlugin, types)
    cli/
      router.ts                  # Command routing (own vs wt passthrough)
      commands/
        init.ts                  # wtdev init
        gateway.ts               # wtdev gateway start/stop/status/logs
        session.ts               # wtdev session
        urls.ts                  # wtdev urls
        skills.ts                # wtdev skills install
        plugins.ts               # wtdev plugins add/list/remove
        create-plugin.ts         # wtdev create-plugin
        completions.ts           # wtdev completions
        doctor.ts                # wtdev doctor
        upgrade.ts               # wtdev upgrade
    gateway/
      index.ts                   # Gateway orchestrator (merges builtins + project + plugin apps)
      proxy.ts                   # Reverse proxy with subdomain routing
      processes.ts               # Thin wrapper around concurrently (readiness, ports, logging)
      builtins.ts                # Built-in apps (diffity)
      dashboard.ts               # HTML dashboard for localhost:PORT
    tmux/
      session.ts                 # tmux session builder
      layout.ts                  # Window/pane layout builder
      urls.ts                    # URL bar pane script
    plugins/
      loader.ts                  # Plugin discovery and loading
      registry.ts                # Plugin registration and lifecycle
    config/
      reader.ts                  # Config file reading and merging
      schema.ts                  # Config validation (wtdev.toml)
      detect.ts                  # Project type auto-detection
    completions/
      zsh.ts                     # zsh completion generator
      bash.ts                    # bash completion generator
      fish.ts                    # fish completion generator
      merge.ts                   # Merge wtdev + wt completions
    types.ts                     # Public type definitions
  templates/
    plugin/                      # Plugin scaffold template
      index.ts.tpl
      package.json.tpl
      README.md.tpl
      test.ts.tpl
    wtdev.toml.tpl               # Default project config
    gateway.mjs.tpl              # Default gateway config
  tests/
    cli/
      router.test.ts
      commands/
        init.test.ts
        gateway.test.ts
        session.test.ts
        urls.test.ts
        skills.test.ts
        plugins.test.ts
        create-plugin.test.ts
        completions.test.ts
        doctor.test.ts
    gateway/
      proxy.test.ts
      processes.test.ts
      builtins.test.ts
      dashboard.test.ts
    tmux/
      session.test.ts
      layout.test.ts
    plugins/
      loader.test.ts
      registry.test.ts
    config/
      reader.test.ts
      schema.test.ts
      detect.test.ts
    completions/
      zsh.test.ts
      bash.test.ts
      merge.test.ts
    integration/
      gateway-e2e.test.ts        # Full gateway start/proxy/stop cycle
      cli-passthrough.test.ts    # wt command passthrough
      plugin-lifecycle.test.ts   # Plugin install/load/execute
  .github/
    workflows/
      ci.yml                     # Lint, typecheck, test on PR
      release.yml                # Publish to npm on tag/release
```

## CI/CD

### CI (`ci.yml`)

Runs on every PR and push to main:

- **Lint**: Biome
- **Typecheck**: `tsc --noEmit`
- **Test**: `vitest run`
- **Build**: `tsup` or `tsc` to verify build succeeds
- Matrix: Node 20, 22

### Release (`release.yml`)

Triggered by GitHub Release or tag push (`v*`):

- Build
- Run full test suite
- Publish to npm as `wtdev`
- Attach binaries/artifacts to GitHub Release

### npm Publishing

```jsonc
{
    "name": "wtdev",
    "bin": { "wtdev": "./dist/bin/wtdev.js" },
    "files": ["dist", "templates"],
    "publishConfig": { "access": "public" }
}
```

Users install globally: `npm install -g wtdev`
Or use directly: `npx wtdev init`
