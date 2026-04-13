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
