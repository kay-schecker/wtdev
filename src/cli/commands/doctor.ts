import { execSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";

export interface CheckResult {
  name: string;
  ok: boolean;
  detail?: string;
  fix?: string;
}

export function runChecks(projectRoot: string): CheckResult[] {
  const results: CheckResult[] = [];
  try {
    const v = execSync("wt --version", { encoding: "utf-8" }).trim();
    results.push({ name: "worktrunk", ok: true, detail: v });
  } catch {
    results.push({
      name: "worktrunk",
      ok: false,
      fix: "Install: https://worktrunk.dev",
    });
  }
  try {
    const v = execSync("tmux -V", { encoding: "utf-8" }).trim();
    results.push({ name: "tmux", ok: true, detail: v });
  } catch {
    results.push({
      name: "tmux",
      ok: false,
      detail: "optional",
      fix: "brew install tmux",
    });
  }
  results.push({ name: "diffity", ok: true, detail: "bundled" });
  for (const cfg of [
    { name: "wtdev.toml", path: ".config/wtdev.toml" },
    { name: "gateway.mjs", path: ".config/gateway.mjs" },
    { name: "wt.toml", path: ".config/wt.toml" },
  ]) {
    const exists = existsSync(join(projectRoot, cfg.path));
    results.push({
      name: cfg.name,
      ok: exists,
      detail: exists ? "found" : "not found",
      fix: exists ? undefined : "Run: wtdev init",
    });
  }
  return results;
}

export function doctorCommand(): void {
  for (const r of runChecks(process.cwd())) {
    const icon = r.ok ? "\x1b[32m✓\x1b[0m" : "\x1b[31m✗\x1b[0m";
    console.log(
      `  ${icon} ${r.name}${r.detail ? ` (${r.detail})` : ""}`,
    );
    if (!r.ok && r.fix) console.log(`    → ${r.fix}`);
  }
}
