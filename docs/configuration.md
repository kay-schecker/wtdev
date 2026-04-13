# Configuration

wtdev uses two levels of configuration: user-level defaults and project-level settings.

## Project Config (`.config/wtdev.toml`)

This is the primary config file. It lives in your project root and is committed to git so the whole team shares the same dev environment setup.

### Full Reference

```toml
# Gateway configuration
[gateway]
apps = ".config/gateway.mjs"      # path to app definitions (relative to project root)

# Built-in gateway apps
[gateway.builtins]
diffity = true                     # include diffity diff viewer (default: true)
diffity-base = "main"              # base branch for diffs (default: "main")

# tmux session management (section present = enabled)
[tmux]
layout = "full"                    # "full" | "minimal" (default: "full")
dev-command = "npm run dev"        # override dev command auto-detection

# Installed plugins
[plugins]
github-issues = "@wtdev/github-issues"
storybook = "wtdev-plugin-storybook"

# Recommended AI agent skills
[skills]
recommend = [
    "steipete/clawdis@tmux",
    { name = "anthropics/skills@frontend-design", auto = false },
]
```

### Sections

#### `[gateway]`

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `apps` | `string` | — | Path to gateway app definitions file |

#### `[gateway.builtins]`

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `diffity` | `bool` | `true` | Enable diffity as a built-in gateway app |
| `diffity-base` | `string` | `"main"` | Base branch for diffity diffs |

#### `[tmux]`

Presence of this section enables tmux. Remove the entire section to disable.

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `layout` | `string` | `"full"` | Window layout: `"full"` or `"minimal"` |
| `dev-command` | `string` | auto-detect | Command for the dev pane |

#### `[plugins]`

Key-value pairs where the key is a local name and the value is the npm package name.

```toml
[plugins]
my-name = "@wtdev/package-name"
```

#### `[skills]`

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `recommend` | `array` | `[]` | List of recommended skills |

Each entry is either:
- A string: `"owner/repo@skill"` (implies `auto = true`)
- An object: `{ name = "owner/repo@skill", auto = false }`

Skills with `auto = true` are installed by `wtdev skills install`. Skills with `auto = false` are only shown as recommendations.

## User Config (`~/.config/wtdev/config.toml`) — optional

Personal defaults that apply to all projects. Project config overrides these values.

```toml
[tmux]
layout = "minimal"       # your preferred default layout
```

This file is optional. If it doesn't exist, built-in defaults are used.

## Gateway App Definitions (`.config/gateway.mjs`)

Separate file for app definitions because they use JavaScript (regex patterns aren't expressible in TOML).

```js
export default {
    apps: [
        {
            name: "portal",
            cwd: "apps/portal",
            command: "pnpm",
            args: ["dev"],
            portEnv: "PORT",
            readyPattern: /ready in|VITE.*ready/i,
        },
    ],
};
```

See [Gateway documentation](gateway.md) for the full app definition reference.

## Config Resolution Order

1. CLI flags (e.g., `--port`)
2. Project config (`.config/wtdev.toml`)
3. User config (`~/.config/wtdev/config.toml`)
4. Built-in defaults

## `wtdev init`

Interactive setup wizard that generates config files:

```bash
$ wtdev init
Welcome to wtdev!

Detected: Node.js monorepo (pnpm)

? Configure dev gateway? (Y/n)
? Apps to proxy (auto-detected): portal, website, docs
? Enable tmux session management? (Y/n)
? tmux layout: (full / minimal)

Created:
  .config/wtdev.toml
  .config/gateway.mjs
```

### What `init` detects

- **pnpm-workspace.yaml**: Scans for workspace packages with `dev` scripts
- **package.json**: Detects available npm scripts
- **Existing .config/wt.toml**: Skips Worktrunk hook generation if present

### What `init` generates

1. `.config/wtdev.toml` — project config
2. `.config/gateway.mjs` — app definitions (if gateway enabled)
3. `.config/wt.toml` — Worktrunk hooks (only if not already present)

## `.gitignore`

Add the runtime data directory to your `.gitignore`:

```
.wtdev/
```
