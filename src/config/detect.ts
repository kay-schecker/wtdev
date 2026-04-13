import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export type ProjectType = "pnpm-monorepo" | "npm" | "unknown";

export function detectProjectType(root: string): ProjectType {
  if (existsSync(join(root, "pnpm-workspace.yaml"))) return "pnpm-monorepo";
  if (existsSync(join(root, "package.json"))) return "npm";
  return "unknown";
}

export function detectDevCommand(root: string): string | undefined {
  if (existsSync(join(root, "pnpm-workspace.yaml"))) {
    if (hasNpmDevScript(root)) return "pnpm dev";
  }
  if (hasNpmDevScript(root)) return "npm run dev";
  const makefilePath = join(root, "Makefile");
  if (existsSync(makefilePath)) {
    const content = readFileSync(makefilePath, "utf-8");
    if (/^dev\s*:/m.test(content)) return "make dev";
  }
  return undefined;
}

function hasNpmDevScript(root: string): boolean {
  const pkgPath = join(root, "package.json");
  if (!existsSync(pkgPath)) return false;
  try {
    const pkg = JSON.parse(readFileSync(pkgPath, "utf-8"));
    return typeof pkg.scripts?.dev === "string";
  } catch {
    return false;
  }
}
