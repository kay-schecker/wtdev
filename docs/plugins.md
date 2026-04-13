# Plugin Development Guide

This guide explains how to create plugins for wtdev.

## Overview

A wtdev plugin is an npm package that exports a `definePlugin` call. Plugins can:

- Register CLI commands accessible via `wtdev <command>`
- Add gateway apps that run behind the reverse proxy
- Hook into the worktree lifecycle (switch, merge, remove, etc.)
- Run setup logic during `wtdev init`

All capabilities are optional — a plugin only needs to implement what it uses.

## Quick Start

```bash
wtdev create-plugin my-plugin
cd wtdev-plugin-my-plugin
npm install
npm test
```

This scaffolds a ready-to-go plugin project with TypeScript, tests, and a `package.json` configured for publishing.

## Plugin Structure

```ts
import { definePlugin } from "wtdev";

export default definePlugin({
    name: "my-plugin",
    commands: { /* ... */ },
    gateway: { /* ... */ },
    hooks: { /* ... */ },
    setup: async (context) => { /* ... */ },
});
```

### `name` (required)

A unique identifier for your plugin. Used in log output and error messages.

```ts
name: "github-issues"
```

### `commands` (optional)

Register CLI commands. Each command becomes available as `wtdev <key>`:

```ts
commands: {
    "issues list": {
        handler: async (args: string[]) => {
            // args contains everything after "wtdev issues list"
            const state = args.includes("--closed") ? "closed" : "open";
            // ... list issues
        },
        description: "List GitHub issues for the current repo",
        completions: () => ["--state=open", "--state=closed", "--label=bug"],
    },
    "issues create": {
        handler: async (args: string[]) => {
            // ... create an issue
        },
        description: "Create a new GitHub issue",
    },
}
```

**`handler(args)`**: Called when the command is invoked. Receives remaining CLI args as a string array.

**`description`**: Shown in `wtdev --help` and completions.

**`completions()`** (optional): Returns an array of completion candidates for shell tab-completion.

### `gateway` (optional)

Add one or more apps to the dev gateway. These run behind the reverse proxy with subdomain routing.

Single app:

```ts
gateway: {
    name: "issues-dashboard",
    command: "node",
    args: ["dashboard.mjs"],
    portEnv: "PORT",
    readyPattern: /listening on port/i,
}
```

Multiple apps:

```ts
gateway: [
    {
        name: "storybook",
        cwd: "apps/storybook",
        command: "pnpm",
        args: ["dev"],
        portEnv: "PORT",
        readyPattern: /Storybook.*started/i,
    },
    {
        name: "chromatic",
        command: "npx",
        args: ["chromatic", "--dev"],
        portArg: "--port",
        readyPattern: /ready/i,
    },
]
```

#### Gateway App Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `name` | `string` | yes | App identifier, used as subdomain (`name.localhost:PORT`) |
| `command` | `string` | yes | Command to run |
| `args` | `string[]` | yes | Command arguments |
| `cwd` | `string` | no | Working directory (relative to project root) |
| `portEnv` | `string` | no | Environment variable name to pass the allocated port |
| `portArg` | `string` | no | CLI argument to pass the allocated port (e.g., `--port`) |
| `readyPattern` | `RegExp` | yes | Regex matched against stdout/stderr to detect readiness |
| `defaultPath` | `string` | no | Redirect `/` to this path (e.g., `/dashboard`) |

Either `portEnv` or `portArg` must be provided so wtdev can tell the app which port to listen on.

### `hooks` (optional)

Hook into Worktrunk's worktree lifecycle events:

```ts
hooks: {
    "pre-start": async (context) => {
        // Before a new worktree is created
    },
    "post-start": async (context) => {
        // After a new worktree is created
    },
    "post-switch": async (context) => {
        // After switching to a worktree
    },
    "pre-commit": async (context) => {
        // Before committing (can throw to abort)
    },
    "pre-merge": async (context) => {
        // Before merging (can throw to abort)
    },
    "post-merge": async (context) => {
        // After merging a worktree
    },
    "pre-remove": async (context) => {
        // Before removing a worktree
    },
}
```

#### HookContext

```ts
interface HookContext {
    branch: string;           // Current branch name
    worktreePath: string;     // Absolute path to the worktree
    repoPath: string;         // Absolute path to the main repo
    repo: string;             // Repository name
    event: string;            // Hook event name
}
```

Hooks that throw an error abort the operation (for `pre-*` hooks) or log a warning (for `post-*` hooks).

### `setup` (optional)

Called during `wtdev init` when the plugin is registered in the project config. Use this for interactive configuration:

```ts
setup: async (context) => {
    // context.prompt() for interactive questions
    // context.writeConfig() to add plugin-specific config
}
```

## Type Reference

Import types directly from `wtdev`:

```ts
import { definePlugin } from "wtdev";
import type {
    WtdevPlugin,
    PluginCommand,
    GatewayApp,
    HookContext,
    SetupContext,
} from "wtdev";
```

### Full Type Definitions

```ts
interface WtdevPlugin {
    name: string;
    commands?: Record<string, PluginCommand>;
    gateway?: GatewayApp | GatewayApp[];
    hooks?: Partial<Record<HookEvent, (context: HookContext) => Promise<void>>>;
    setup?: (context: SetupContext) => Promise<void>;
}

interface PluginCommand {
    handler: (args: string[]) => Promise<void>;
    description: string;
    completions?: () => string[];
}

interface GatewayApp {
    name: string;
    command: string;
    args: string[];
    cwd?: string;
    portEnv?: string;
    portArg?: string;
    readyPattern: RegExp;
    defaultPath?: string;
}

type HookEvent =
    | "pre-start"
    | "post-start"
    | "post-switch"
    | "pre-commit"
    | "pre-merge"
    | "post-merge"
    | "pre-remove";

interface HookContext {
    branch: string;
    worktreePath: string;
    repoPath: string;
    repo: string;
    event: string;
}

interface SetupContext {
    projectRoot: string;
    config: Record<string, unknown>;
}
```

## Naming and Publishing

### Package Naming

- Official plugins: `@wtdev/<name>` (maintained by wtdev team)
- Community plugins: `wtdev-plugin-<name>`

### package.json

Add the `wtdev-plugin` keyword so your plugin is discoverable via `wtdev plugins search`:

```json
{
    "name": "wtdev-plugin-storybook",
    "version": "1.0.0",
    "keywords": ["wtdev-plugin"],
    "main": "dist/index.js",
    "types": "dist/index.d.ts",
    "peerDependencies": {
        "wtdev": "^1.0.0"
    }
}
```

### Testing

Use the plugin test utilities (included in the scaffold):

```ts
import { createTestContext } from "wtdev/testing";

test("issues list command", async () => {
    const ctx = createTestContext({ branch: "main", repo: "my-repo" });
    await plugin.commands["issues list"].handler(["--state=open"]);
    // assert output
});
```

## Example Plugins

### Minimal — just a command

```ts
import { definePlugin } from "wtdev";

export default definePlugin({
    name: "hello",
    commands: {
        hello: {
            handler: async () => console.log("Hello from wtdev!"),
            description: "Say hello",
        },
    },
});
```

### Gateway app — Storybook

```ts
import { definePlugin } from "wtdev";

export default definePlugin({
    name: "storybook",
    gateway: {
        name: "storybook",
        cwd: "apps/storybook",
        command: "pnpm",
        args: ["dev"],
        portEnv: "PORT",
        readyPattern: /Storybook.*started|Local:/i,
    },
});
```

### Full plugin — GitHub Issues

```ts
import { definePlugin } from "wtdev";

export default definePlugin({
    name: "github-issues",

    commands: {
        "issues list": {
            handler: async (args) => {
                const { execSync } = await import("node:child_process");
                const state = args.includes("--closed") ? "closed" : "open";
                const result = execSync(`gh issue list --state ${state}`, {
                    encoding: "utf-8",
                });
                console.log(result);
            },
            description: "List GitHub issues",
            completions: () => ["--state=open", "--state=closed"],
        },
    },

    hooks: {
        "post-switch": async (context) => {
            // Check if branch name matches an issue number
            const match = context.branch.match(/^(\d+)-/);
            if (match) {
                const { execSync } = await import("node:child_process");
                execSync(
                    `gh issue edit ${match[1]} --add-label "in-progress"`,
                    { stdio: "ignore" },
                );
            }
        },
        "post-merge": async (context) => {
            const match = context.branch.match(/^(\d+)-/);
            if (match) {
                const { execSync } = await import("node:child_process");
                execSync(`gh issue close ${match[1]}`, { stdio: "ignore" });
            }
        },
    },
});
```
