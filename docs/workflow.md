# Workflow Guide

This guide walks through a complete development workflow with wtdev, from starting a feature to merging it.

## Overview

```
wtdev switch --create feature    Create isolated worktree
        |
wtdev session                    Start tmux with Claude Code + dev servers
        |
    Write code                   AI-assisted development
        |
/diffity-review                  AI reviews your changes
        |
/diffity-resolve                 AI fixes review comments
        |
    Verify in browser            diff.localhost:PORT
        |
wtdev merge                      Merge when ready
```

## Setup (One Time)

### Install wtdev

```bash
npm install -g wtdev
```

### Initialize Your Project

```bash
cd my-project
wtdev init
```

The wizard detects your project type and creates:
- `.config/wtdev.toml` — gateway and tmux configuration
- `.config/gateway.mjs` — dev server definitions
- `.config/wt.toml` — Worktrunk hooks (if not present)

### Install AI Skills

```bash
wtdev skills install
```

This installs the Diffity skills for AI-powered code review:

| Skill | What it does |
|-------|-------------|
| `/diffity-diff` | Open the diff viewer in your browser |
| `/diffity-review` | AI reviews your diff and leaves inline comments |
| `/diffity-resolve` | AI reads review comments and applies fixes |
| `/diffity-tree` | Browse files with the tree viewer |
| `/diffity-resolve-tree` | Resolve comments from the tree browser |
| `/diffity-tour` | Create a guided code tour for a feature |

### Install Shell Completions

```bash
wtdev completions install
```

## Daily Workflow

### 1. Start Your Session

```bash
wtdev session
```

This creates a tmux session with one window per active worktree. Each window has:

- **Claude Code** (left) — AI coding assistant with a named session
- **Shell** (top right) — for git, tests, manual commands
- **Dev server** (bottom right) — auto-detected (`pnpm dev`, `npm run dev`, etc.)
- **URL bar** (bottom) — shows active gateway URLs

Switch between worktrees with tmux: `Ctrl-a n` (next) / `Ctrl-a p` (previous).

### 2. Create a Feature Branch

```bash
wtdev switch --create 42-add-billing
```

This creates a new worktree via Worktrunk and adds a new tmux window for it.

### 3. Write Code

Use Claude Code in the left pane. It's started with a named session so you can resume later:

```
claude -n "my-app:42-add-billing"
```

Your dev servers are running in the background. Access them via:

```
portal.localhost:8080     your app
api.localhost:8080        your API
diff.localhost:8080       live diff viewer
```

### 4. Review Your Changes

#### Visual Review

Open `diff.localhost:8080` to see your changes in the browser with:
- Syntax-highlighted diffs
- File tree navigation
- Inline commenting

#### AI Review

In Claude Code, run:

```
/diffity-review
```

The AI reviews your diff against the base branch and leaves comments on specific lines — just like a human reviewer would on a pull request.

#### Example Review Flow

```
> /diffity-review

Reviewing diff against main...

Comment on src/billing/service.ts:42
  "This function doesn't handle the case where the account
   has been deleted. Add a null check before accessing
   account.plan."

Comment on src/billing/types.ts:15
  "The BillingPlan type should include a 'trial' variant
   to match the database schema."

2 comments left. Run /diffity-resolve to fix them.
```

### 5. Fix Review Comments

```
/diffity-resolve
```

The AI reads each review comment and applies fixes directly to your code. It explains what it changed:

```
Resolving 2 comments...

  src/billing/service.ts:42
  Added null check for deleted accounts with early return.

  src/billing/types.ts:15
  Added 'trial' to BillingPlan union type.

2/2 comments resolved.
```

### 6. Verify and Iterate

Open `diff.localhost:8080` again to verify the fixes look correct. Run another review round:

```
/diffity-review
```

Repeat until the review comes back clean.

### 7. Merge

```bash
wtdev merge
```

Worktrunk runs your pre-merge hooks (tests, linting, typecheck), merges the branch, and cleans up the worktree.

## Multi-Project Workflow

When working across multiple projects, `wtdev session` creates windows for all active worktrees across all configured repos.

```
tmux windows:
  0: platform:billing
  1: platform:main
  2: web:redesign
  3: web:main
```

Each window has its own gateway instance with isolated ports (determined by branch name), so URLs don't collide between worktrees.

## Code Tours

When you finish a feature, create a guided tour for your team:

```
/diffity-tour
```

This generates a step-by-step walkthrough of your changes that opens in the browser. Share the URL with reviewers so they can understand the feature in context.

## Tips

### Resume a Session

If your terminal closes, just run `wtdev session` again — tmux reattaches to the existing session.

### Check Health

```bash
wtdev doctor
```

Verifies all tools are installed, configs are valid, and recommended skills are present.

### View Logs

```bash
wtdev gateway logs portal    # single app
wtdev gateway logs            # all apps
```

### Custom Layouts

For projects that don't need Claude Code or a dev server, use the minimal layout:

```toml
[tmux]
layout = "minimal"
```

### Disable tmux

Remove the `[tmux]` section from your config. The gateway and all other features still work standalone.
