# tmux Session Management

wtdev can create and manage tmux sessions with one window per active worktree, giving you a consistent development layout across all your projects.

## Prerequisites

tmux must be installed on your system. If it's missing, `wtdev session` will show an error with install instructions.

## Opt-in

tmux is enabled by adding a `[tmux]` section to your config. No section means no tmux — wtdev never starts tmux sessions unless you've opted in.

```toml
# .config/wtdev.toml
[tmux]
layout = "full"
```

## Commands

### `wtdev session`

Start or reattach the tmux session for the current project.

```bash
wtdev session              # start or reattach
wtdev session --detach     # start in background
```

If a session already exists, it reattaches. Otherwise, it creates a new session with one window per active worktree.

### `wtdev urls`

Show the active dev server URLs for the current worktree.

```bash
$ wtdev urls
portal.localhost:8080  api.localhost:8080  diff.localhost:8080
```

This is the same information shown in the URL bar pane.

## Layouts

### `full` (default)

Four panes: Claude Code (left), Shell (top right), Dev server (bottom right), and a URL bar at the bottom.

```
+------------------------------+---------------------+
|                              |                     |
|   Claude Code                |   Shell             |
|   claude -n "repo:branch"    |                     |
|                              +---------------------+
|                              |                     |
|                              |   Dev (npm run dev)  |
|                              |                     |
+------------------------------+---------------------+
| portal.localhost:8080  diff.localhost:8080          |
+----------------------------------------------------+
```

- **Claude Code** (60% width): Starts `claude -n "{repo}:{branch}"` with a named session for easy resume
- **Shell** (40% width, top): Empty shell for git, tests, manual commands
- **Dev** (40% width, bottom): Runs the detected or configured dev command
- **URL bar** (3 lines, bottom): Shows active gateway URLs, refreshes every 5 seconds

### `minimal`

Two panes: Claude Code and Shell.

```
+------------------------------+---------------------+
|                              |                     |
|   Claude Code                |   Shell             |
|                              |                     |
+------------------------------+---------------------+
```

## Window Naming

Each window is named `{repo}:{branch}`:

```
dev: 3 windows
  0: platform:billing*
  1: platform:deployment
  2: web:main
```

## Dev Command Detection

The dev pane auto-detects what to run:

1. `pnpm-workspace.yaml` exists → `pnpm dev`
2. `package.json` has `scripts.dev` → `npm run dev`
3. `Makefile` has a `dev` target → `make dev`
4. None of the above → empty shell

Override with:

```toml
[tmux]
dev-command = "cargo watch -x run"
```

## URL Bar

The bottom pane reads `.wtdev/gateway.env` and displays active URLs. It refreshes every 5 seconds and shows "No dev servers running" when no gateway is active.

## Configuration

### Project Config

```toml
# .config/wtdev.toml
[tmux]
layout = "full"              # "full" | "minimal"
dev-command = "npm run dev"  # override auto-detection
```

### User Config (optional)

Set a personal default layout:

```toml
# ~/.config/wtdev/config.toml
[tmux]
layout = "minimal"
```

Project config overrides user config.
