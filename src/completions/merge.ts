import { execSync } from "node:child_process";
import { BUILTIN_COMMANDS } from "../cli/router.js";

export function mergeCompletions(a: string[], b: string[]): string[] {
  return [...new Set([...a, ...b])];
}

export function getWtCommands(): string[] {
  try {
    const output = execSync("wt --help", {
      encoding: "utf-8",
      stdio: ["pipe", "pipe", "pipe"],
    });
    const cmds: string[] = [];
    for (const line of output.split("\n")) {
      const m = line.match(/^\s{2,4}(\w[\w-]*)/);
      if (m) cmds.push(m[1]);
    }
    return cmds;
  } catch {
    return [];
  }
}

export function getAllCompletions(): string[] {
  return mergeCompletions([...BUILTIN_COMMANDS], getWtCommands());
}
