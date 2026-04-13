# wtdev

**Your dev environment, supercharged.** One command to start a gateway, tmux session, and AI tools for every worktree.

wtdev wraps [Worktrunk](https://worktrunk.dev) and adds what's missing: a local reverse proxy, tmux session management, AI-powered code review, and a plugin system.

<!-- TODO: Replace with generated GIF after VHS tape is recorded -->
<!-- ![wtdev demo](docs/assets/demo.gif) -->

## The Problem

You're working on a feature branch. You need your dev server running, a diff viewer open, Claude Code ready, and clean URLs for each service. Across multiple worktrees. Across multiple projects. Every time you switch context, you rebuild this setup manually.

## The Solution

```bash
wtdev session
```

One command. Every active worktree gets its own tmux window with Claude Code, a shell, your dev servers, and clean URLs — all routed through a local gateway.

```
+------------------------------+---------------------+
|                              |                     |
|   Claude Code                |   Shell             |
|   claude -n "web:billing"    |                     |
|                              +---------------------+
|                              |                     |
|                              |   pnpm dev          |
|                              |                     |
+------------------------------+---------------------+
| portal.localhost:8080  diff.localhost:8080          |
+----------------------------------------------------+
```

## Quick Start

The fastest way — no install needed:

```bash
cd my-project
npx wtdev init
npx wtdev gateway start
```

Or install as a dev dependency (recommended for teams):

```bash
npm install -D wtdev
npx wtdev init
```

Or install globally:

```bash
npm install -g wtdev
wtdev init
```

Then start your dev environment:

```bash
npx wtdev session          # full tmux layout
npx wtdev gateway start    # just the gateway
```

## Prerequisites

- [Worktrunk](https://worktrunk.dev) (`wt`) installed and in PATH
- [tmux](https://github.com/tmux/tmux) (optional, for session management)
- Node.js 20+

---

## Workflow Guide

> All commands below work with `npx wtdev` or just `wtdev` if installed globally.

wtdev is designed around a branch-based workflow with AI-assisted code review. Here's how everything fits together:

### 1. Start a Feature

```bash
wtdev switch --create 42-add-billing
```

This creates a new worktree (via Worktrunk) and isolates your work.

### 2. Start Your Dev Environment

```bash
wtdev gateway start
```

Your apps are now running with clean URLs:

```
portal.localhost:8080     your app
api.localhost:8080        your API
diff.localhost:8080       live diff viewer (built-in)
localhost:8080            dashboard with all URLs
```

Or use `wtdev session` to get the full tmux layout with Claude Code included.

### 3. Write Code with AI

Claude Code runs in the left pane of your tmux window, with a named session that persists across restarts:

```bash
claude -n "web:42-add-billing"    # auto-started by wtdev session
```

### 4. Review Your Changes

Open `diff.localhost:8080` in your browser — [Diffity](https://diffity.dev) shows your changes against the base branch with syntax highlighting, inline comments, and file tree navigation.

With the recommended Diffity skills installed, your AI agent can also:

| Skill | What it does |
|-------|-------------|
| `/diffity-review` | AI reviews your diff and leaves comments |
| `/diffity-resolve` | AI reads review comments and fixes the code |
| `/diffity-diff` | Open the diff viewer from the terminal |
| `/diffity-tree` | Browse and comment on files in the tree view |
| `/diffity-resolve-tree` | Resolve comments from the tree browser |
| `/diffity-tour` | Create a guided code tour explaining a feature |

Install them all with one command:

```bash
wtdev skills install
```

### 5. Iterate on Feedback

A typical review cycle looks like this:

```
You write code
    ↓
/diffity-review        → AI reviews your diff, leaves comments
    ↓
/diffity-resolve       → AI reads comments, applies fixes
    ↓
Open diff.localhost     → verify changes visually
    ↓
/diffity-review        → another round until clean
    ↓
wtdev merge             → merge when ready
```

### 6. Merge and Clean Up

```bash
wtdev merge
```

Worktrunk handles the merge, runs pre-merge hooks (tests, linting), and cleans up the worktree.

---

## How It Works

wtdev is a **transparent proxy** for Worktrunk. All `wt` commands work through `wtdev`:

```bash
wtdev switch --create feature-x   # → wt switch --create feature-x
wtdev merge                        # → wt merge
wtdev list                         # → wt list
```

On top of that, wtdev adds its own commands:

```bash
wtdev init                  # Interactive project setup
wtdev gateway start         # Start dev gateway proxy
wtdev gateway stop          # Stop dev gateway
wtdev gateway status        # Show URLs + process status
wtdev gateway logs [app]    # Tail app logs
wtdev session               # Start/reattach tmux session
wtdev urls                  # Show active dev URLs
wtdev skills install        # Install recommended AI skills
wtdev plugins add <pkg>     # Install a plugin
wtdev doctor                # Check setup health
wtdev completions install   # Install shell completions
```

## Dev Gateway

The gateway is a local reverse proxy that gives each dev server a clean subdomain URL.

### Configuration

Create `.config/gateway.mjs` in your project:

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
        {
            name: "api",
            cwd: "apps/api",
            command: "pnpm",
            args: ["dev"],
            portEnv: "PORT",
            readyPattern: /listening on/i,
        },
    ],
};
```

Reference it in `.config/wtdev.toml`:

```toml
[gateway]
apps = ".config/gateway.mjs"
```

### Built-in Apps

[Diffity](https://diffity.dev) is included by default at `diff.localhost:PORT`. Disable it:

```toml
[gateway.builtins]
diffity = false
```

### Features

- Subdomain-based routing (`{app}.localhost:{port}`)
- WebSocket support (HMR works out of the box)
- Process readiness detection
- Auto-restart on crash (max 3 retries)
- Per-app logs in `.wtdev/logs/`
- HTML dashboard at `localhost:PORT`

See the full [Gateway documentation](docs/gateway.md).

## tmux Sessions

One window per active worktree, with a configurable layout.

```bash
wtdev session
```

Opt-in by adding a `[tmux]` section to your config:

```toml
[tmux]
layout = "full"
```

**Layouts:** `full` (Claude Code + Shell + Dev + URL bar) or `minimal` (Claude Code + Shell).

**Dev command auto-detection:** pnpm dev → npm run dev → make dev → empty shell. Override with `dev-command`.

See the full [tmux documentation](docs/tmux.md).

## Plugins

Extend wtdev with additional commands, gateway apps, and lifecycle hooks.

```bash
wtdev plugins add @wtdev/github-issues
wtdev plugins search storybook
wtdev create-plugin my-plugin
```

```ts
import { definePlugin } from "wtdev";

export default definePlugin({
    name: "my-plugin",
    commands: { /* ... */ },
    gateway: { /* ... */ },
    hooks: { /* ... */ },
});
```

See the full [Plugin Development Guide](docs/plugins.md).

## Skills

wtdev recommends and installs [AI agent skills](https://skills.sh/) for your project. By default, it suggests the [Diffity skills](https://diffity.dev) for AI-powered code review:

```toml
[skills]
recommend = [
    "kamranahmedse/diffity@diffity-diff",
    "kamranahmedse/diffity@diffity-review",
    "kamranahmedse/diffity@diffity-resolve",
    "kamranahmedse/diffity@diffity-resolve-tree",
    "kamranahmedse/diffity@diffity-tree",
    "kamranahmedse/diffity@diffity-tour",
]
```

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

Add project-specific skills alongside:

```toml
[skills]
recommend = [
    "kamranahmedse/diffity@diffity-diff",
    "kamranahmedse/diffity@diffity-review",
    "kamranahmedse/diffity@diffity-resolve",
    "kamranahmedse/diffity@diffity-resolve-tree",
    "kamranahmedse/diffity@diffity-tree",
    "kamranahmedse/diffity@diffity-tour",
    "steipete/clawdis@tmux",
    { name = "anthropics/skills@frontend-design", auto = false },
]
```

## Configuration Reference

### Project Config (`.config/wtdev.toml`)

```toml
[gateway]
apps = ".config/gateway.mjs"

[gateway.builtins]
diffity = true
diffity-base = "main"

[tmux]
layout = "full"
dev-command = "npm run dev"

[plugins]
github-issues = "@wtdev/github-issues"

[skills]
recommend = [
    "kamranahmedse/diffity@diffity-diff",
    "kamranahmedse/diffity@diffity-review",
    "kamranahmedse/diffity@diffity-resolve",
    "kamranahmedse/diffity@diffity-resolve-tree",
    "kamranahmedse/diffity@diffity-tree",
    "kamranahmedse/diffity@diffity-tour",
]
```

### User Config (`~/.config/wtdev/config.toml`) — optional

```toml
[tmux]
layout = "full"
```

See the full [Configuration Reference](docs/configuration.md).

## Health Check

```bash
$ wtdev doctor
  worktrunk (wt) installed: v0.33.0
  tmux installed: v3.4
  diffity available (bundled)
  .config/wtdev.toml found
  .config/gateway.mjs found
  Recommended skill not installed: kamranahmedse/diffity@diffity-review
    Run: wtdev skills install
```

## Shell Completions

```bash
wtdev completions install
```

Merges wtdev's own commands with all Worktrunk commands into a single completion set. Supports zsh, bash, and fish.

## Terminal Demo

The demo GIF is generated with [VHS](https://github.com/charmbracelet/vhs). To regenerate:

```bash
brew install charmbracelet/tap/vhs
vhs docs/assets/demo.tape
```

## License

MIT
