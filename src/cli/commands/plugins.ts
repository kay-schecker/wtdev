import { spawnSync, execSync } from "node:child_process";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { parse as parseTOML, stringify as stringifyTOML } from "smol-toml";

export function pluginsCommand(
  subcommand: string | undefined,
  args: string[],
): void {
  switch (subcommand) {
    case "add": {
      const pkg = args[0];
      if (!pkg) {
        console.error("Usage: wtdev plugins add <package>");
        process.exit(1);
      }
      spawnSync("npm", ["install", pkg], {
        stdio: "inherit",
        cwd: process.cwd(),
      });
      addToConfig(pkg);
      console.log(`Plugin ${pkg} installed.`);
      break;
    }
    case "list": {
      const p = join(process.cwd(), ".config/wtdev.toml");
      if (!existsSync(p)) {
        console.log("No plugins.");
        return;
      }
      const raw = parseTOML(readFileSync(p, "utf-8")) as Record<
        string,
        unknown
      >;
      const plugins = raw.plugins as Record<string, string> | undefined;
      if (!plugins || Object.keys(plugins).length === 0) {
        console.log("No plugins.");
        return;
      }
      for (const [n, pk] of Object.entries(plugins))
        console.log(`  ${n}: ${pk}`);
      break;
    }
    case "remove": {
      const pkg = args[0];
      if (!pkg) {
        console.error("Usage: wtdev plugins remove <package>");
        process.exit(1);
      }
      spawnSync("npm", ["uninstall", pkg], {
        stdio: "inherit",
        cwd: process.cwd(),
      });
      removeFromConfig(pkg);
      console.log(`Plugin ${pkg} removed.`);
      break;
    }
    case "search": {
      const q = args.join(" ");
      if (!q) {
        console.error("Usage: wtdev plugins search <query>");
        process.exit(1);
      }
      try {
        execSync(`npm search wtdev-plugin-${q}`, { stdio: "inherit" });
      } catch {}
      break;
    }
    default:
      console.error("Usage: wtdev plugins <add|list|remove|search>");
      process.exit(1);
  }
}

function addToConfig(pkg: string): void {
  const p = join(process.cwd(), ".config/wtdev.toml");
  if (!existsSync(p)) return;
  const raw = parseTOML(readFileSync(p, "utf-8")) as Record<string, unknown>;
  if (!raw.plugins) raw.plugins = {};
  const name = pkg
    .replace(/^@wtdev\//, "")
    .replace(/^wtdev-plugin-/, "");
  (raw.plugins as Record<string, string>)[name] = pkg;
  writeFileSync(p, stringifyTOML(raw));
}

function removeFromConfig(pkg: string): void {
  const p = join(process.cwd(), ".config/wtdev.toml");
  if (!existsSync(p)) return;
  const raw = parseTOML(readFileSync(p, "utf-8")) as Record<string, unknown>;
  const pl = raw.plugins as Record<string, string> | undefined;
  if (!pl) return;
  for (const [n, v] of Object.entries(pl))
    if (v === pkg) {
      delete pl[n];
      break;
    }
  writeFileSync(p, stringifyTOML(raw));
}
