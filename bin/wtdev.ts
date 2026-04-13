#!/usr/bin/env node

import { resolveCommand, passthroughToWt } from "../src/cli/router.js";
import { readFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));

function getVersion(): string {
  try {
    const pkg = JSON.parse(readFileSync(join(__dirname, "..", "..", "package.json"), "utf-8"));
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
      console.error(`Command '${resolved.command}' is not yet implemented.`);
      process.exit(1);
      break;
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
