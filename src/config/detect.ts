import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, basename } from "node:path";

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

export interface DetectedApp {
	name: string;
	cwd: string;
	command: string;
	args: string[];
	portEnv: string;
}

/**
 * Auto-detect apps in a monorepo or single project.
 * Scans pnpm workspace dirs for packages with a `dev` script.
 */
export function detectApps(root: string): DetectedApp[] {
	const apps: DetectedApp[] = [];
	const isPnpm = existsSync(join(root, "pnpm-workspace.yaml"));

	if (isPnpm) {
		// Parse workspace packages globs from pnpm-workspace.yaml
		const wsContent = readFileSync(join(root, "pnpm-workspace.yaml"), "utf-8");
		const packageDirs = parseWorkspaceGlobs(root, wsContent);

		for (const dir of packageDirs) {
			if (!existsSync(join(dir, "package.json"))) continue;
			try {
				const pkg = JSON.parse(readFileSync(join(dir, "package.json"), "utf-8"));
				if (typeof pkg.scripts?.dev === "string") {
					const name = pkg.name
						? pkg.name.replace(/^@[^/]+\//, "") // strip scope
						: basename(dir);
					apps.push({
						name,
						cwd: dir.replace(`${root}/`, ""), // relative path
						command: "pnpm",
						args: ["dev"],
						portEnv: "PORT",
					});
				}
			} catch {}
		}
	} else if (hasNpmDevScript(root)) {
		// Single project with dev script
		try {
			const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf-8"));
			const name = pkg.name?.replace(/^@[^/]+\//, "") ?? basename(root);
			apps.push({
				name,
				cwd: ".",
				command: "npm",
				args: ["run", "dev"],
				portEnv: "PORT",
			});
		} catch {}
	}

	return apps;
}

/**
 * Parse simple pnpm-workspace.yaml globs like `apps/*` and `packages/*`.
 * Returns absolute paths to matching directories.
 */
function parseWorkspaceGlobs(root: string, content: string): string[] {
	const dirs: string[] = [];
	const lines = content.split("\n");
	let inPackages = false;

	for (const line of lines) {
		const trimmed = line.trim();
		if (trimmed === "packages:") {
			inPackages = true;
			continue;
		}
		if (inPackages && trimmed.startsWith("- ")) {
			const glob = trimmed.slice(2).trim().replace(/['"`]/g, "");
			// Support simple `dir/*` globs
			if (glob.endsWith("/*")) {
				const parentDir = join(root, glob.slice(0, -2));
				if (existsSync(parentDir)) {
					for (const entry of readdirSync(parentDir, { withFileTypes: true })) {
						if (entry.isDirectory()) {
							dirs.push(join(parentDir, entry.name));
						}
					}
				}
			} else if (!glob.includes("*")) {
				// Exact path
				const dir = join(root, glob);
				if (existsSync(dir)) dirs.push(dir);
			}
		} else if (inPackages && !trimmed.startsWith("-") && !trimmed.startsWith("#") && trimmed !== "") {
			inPackages = false;
		}
	}

	return dirs;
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
