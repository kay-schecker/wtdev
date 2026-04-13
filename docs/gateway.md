# Dev Gateway

The dev gateway is a local reverse proxy that routes subdomain requests to your dev server processes.

## How It Works

When you run `wtdev gateway start`, wtdev:

1. Reads your app definitions from `.config/gateway.mjs`
2. Merges them with built-in apps (Diffity)
3. Merges any gateway apps from installed plugins
4. Starts each app as a child process with a dynamically allocated port
5. Starts a reverse proxy that routes `{app}.localhost:{port}` to the correct backend
6. Serves a dashboard at `localhost:{port}` listing all apps and their status

```
                        Request: portal.localhost:8080
                                    |
                                    v
                          +------------------+
                          |  Reverse Proxy   |
                          |  (port 8080)     |
                          +------------------+
                           /        |        \
                          v         v         v
                    portal:3001  api:3002  diff:3003
                    (Vite)       (Node)    (Diffity)
```

## Commands

### `wtdev gateway start`

Start the gateway and all configured apps.

```bash
wtdev gateway start                  # auto-detect or use last port
wtdev gateway start --port 8080      # specific port
wtdev gateway start --apps portal    # only start specific apps
```

**Port resolution:**

1. `--port` flag if provided
2. Worktrunk's `hash_port` if inside a worktree (branch-deterministic)
3. Free port via `get-port`

### `wtdev gateway stop`

Gracefully shut down the gateway and all app processes.

```bash
wtdev gateway stop
```

Sends SIGTERM to all processes, waits 5 seconds, then SIGKILL if needed.

### `wtdev gateway status`

Show the current state of all apps.

```bash
$ wtdev gateway status
Gateway running on port 8080

  portal    ready     portal.localhost:8080
  api       ready     api.localhost:8080
  diff      ready     diff.localhost:8080
  storybook starting  storybook.localhost:8080
```

### `wtdev gateway logs`

Tail logs for a specific app or all apps.

```bash
wtdev gateway logs portal    # single app
wtdev gateway logs            # all apps (interleaved)
```

Logs are stored in `.wtdev/logs/{app-name}.log`.

## App Configuration

### `.config/gateway.mjs`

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

### App Definition Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `name` | `string` | yes | Identifier, becomes the subdomain |
| `command` | `string` | yes | Command to execute |
| `args` | `string[]` | yes | Arguments for the command |
| `cwd` | `string` | no | Working directory relative to project root (default: project root) |
| `portEnv` | `string` | no | Env var to pass the port (e.g., `"PORT"`) |
| `portArg` | `string` | no | CLI flag to pass the port (e.g., `"--port"`) |
| `readyPattern` | `RegExp` | yes | Regex to detect when the app is ready |
| `defaultPath` | `string` | no | Redirect root URL to a specific path |

You must provide either `portEnv` or `portArg` so wtdev can assign ports dynamically.

## Built-in Apps

### Diffity

A diff viewer is included by default, accessible at `diff.localhost:{port}`. It shows the diff between your current branch and the base branch.

Configure in `.config/wtdev.toml`:

```toml
[gateway.builtins]
diffity = true         # default: true
diffity-base = "main"  # default: "main"
```

Set `diffity = false` to disable it.

## Process Management

Process orchestration is built on [concurrently](https://github.com/open-cli-tools/concurrently), a battle-tested library (14.5M weekly npm downloads) that handles process spawning, restart, and shutdown. wtdev adds readiness detection and port management on top.

### Readiness Detection

Each app defines a `readyPattern` regex. wtdev subscribes to the process stdout (via concurrently's RxJS Subject) and matches against the pattern. Once detected, the app is marked as "ready" and the proxy starts routing traffic to it.

Before readiness, the proxy returns a 502 page indicating the app is starting.

### Auto-Restart

If an app process exits unexpectedly, concurrently restarts it automatically (configurable retries with exponential backoff). After max retries, the app is marked as "crashed" and left stopped.

### Graceful Shutdown

On `wtdev gateway stop` or SIGINT/SIGTERM:

1. SIGTERM sent to all app process trees (via concurrently's built-in `tree-kill`)
2. Wait up to 5 seconds (`killTimeout`)
3. SIGKILL if still running

### WebSocket

The proxy handles WebSocket upgrade requests, routing them by subdomain just like HTTP. This means HMR (Hot Module Replacement) works out of the box for Vite, Next.js, and similar tools.

## Runtime Data

All runtime data is stored in `.wtdev/` (add to `.gitignore`):

```
.wtdev/
  gateway.pid       # PID of the gateway process
  gateway.env       # Port registry
  logs/
    portal.log      # Per-app logs
    api.log
    diff.log
```

### `gateway.env`

Contains port assignments for scripts and tooling:

```
GATEWAY_PORT=8080
PORTAL_PORT=3001
API_PORT=3002
DIFF_PORT=3003
```

## Dashboard

Visiting `localhost:{port}` (without a subdomain) shows an HTML dashboard listing all apps with:

- App name and URL (clickable)
- Status indicator (starting / ready / crashed)

The dashboard auto-refreshes.
