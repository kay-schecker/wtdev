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
          console.error(`Unknown command: ${command}`);
          process.exit(1);
      }
      break;
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
