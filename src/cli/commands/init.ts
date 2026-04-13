import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { detectApps, detectProjectType } from "../../config/detect.js";
import type { DetectedApp } from "../../config/detect.js";

const DEFAULT_SKILLS = [
	"max-sixty/worktrunk",
	"kamranahmedse/diffity@diffity-diff",
	"kamranahmedse/diffity@diffity-review",
	"kamranahmedse/diffity@diffity-resolve",
	"kamranahmedse/diffity@diffity-resolve-tree",
	"kamranahmedse/diffity@diffity-tree",
	"kamranahmedse/diffity@diffity-tour",
];

const WT_HOOKS = `# ============================================================================
# wtdev hooks — forwards all lifecycle events to wtdev for gateway + plugins
# ============================================================================

[pre-start]
wtdev = "npx wtdev hook pre-start"

[post-start]
wtdev = "npx wtdev hook post-start"

[post-switch]
wtdev = "npx wtdev hook post-switch"

[pre-commit]
wtdev = "npx wtdev hook pre-commit"

[pre-merge]
wtdev = "npx wtdev hook pre-merge"

[post-merge]
wtdev = "npx wtdev hook post-merge"

[pre-remove]
wtdev = "npx wtdev hook pre-remove"
`;

async function ask(rl: ReturnType<typeof createInterface>, q: string): Promise<string> {
	return new Promise((resolve) => rl.question(q, resolve));
}

export async function initCommand(): Promise<void> {
	const root = process.cwd();
	const rl = createInterface({ input: process.stdin, output: process.stdout });
	console.log("\nWelcome to wtdev!\n");
	const pt = detectProjectType(root);
	if (pt !== "unknown") console.log(`Detected: ${pt}\n`);

	// Gateway
	const gw = (await ask(rl, "Configure dev gateway? (Y/n) ")).trim();
	const wantGw = gw === "" || gw.toLowerCase() === "y";

	// Auto-detect apps
	let selectedApps: DetectedApp[] = [];
	if (wantGw) {
		const detected = detectApps(root);
		if (detected.length > 0) {
			const names = detected.map((a) => a.name).join(", ");
			console.log(`  Auto-detected apps: ${names}`);
			const confirm = (await ask(rl, `  Use these? (Y/n) `)).trim();
			if (confirm === "" || confirm.toLowerCase() === "y") {
				selectedApps = detected;
			}
		} else {
			console.log("  No apps auto-detected. You can add them manually later.");
		}
	}

	// tmux
	const tm = (await ask(rl, "Enable tmux session management? (Y/n) ")).trim();
	const wantTm = tm === "" || tm.toLowerCase() === "y";

	let layout: "full" | "minimal" = "full";
	if (wantTm) {
		const l = (await ask(rl, "tmux layout (full / minimal): ")).trim();
		if (l === "minimal") layout = "minimal";
	}

	rl.close();
	mkdirSync(join(root, ".config"), { recursive: true });

	// wtdev.toml
	const lines: string[] = [];
	if (wantGw) {
		if (selectedApps.length > 0) {
			// Inline apps in TOML
			lines.push("[gateway]", "");
			for (const app of selectedApps) {
				lines.push("[[gateway.apps]]");
				lines.push(`name = "${app.name}"`);
				lines.push(`command = "${app.command}"`);
				lines.push(`args = [${app.args.map((a) => `"${a}"`).join(", ")}]`);
				lines.push(`cwd = "${app.cwd}"`);
				lines.push(`port-env = "${app.portEnv}"`);
				lines.push(`ready-pattern = "ready|listening|started|localhost"`)
				lines.push("");
			}
		} else {
			lines.push("[gateway]", "# Add apps here or point to a JS file:", '# apps = ".config/gateway.mjs"', "");
		}
	}
	if (wantTm) lines.push("[tmux]", `layout = "${layout}"`, "");
	lines.push("[skills]", "recommend = [", ...DEFAULT_SKILLS.map((s) => `    "${s}",`), "]");
	writeFileSync(join(root, ".config/wtdev.toml"), `${lines.join("\n")}\n`);
	console.log("  Created .config/wtdev.toml");

	if (selectedApps.length > 0) {
		console.log(`  Configured ${selectedApps.length} app(s): ${selectedApps.map((a) => a.name).join(", ")}`);
	}

	// wt.toml — add wtdev hooks, preserving existing content
	const wtTomlPath = join(root, ".config/wt.toml");
	if (existsSync(wtTomlPath)) {
		const existing = readFileSync(wtTomlPath, "utf-8");
		if (existing.includes("wtdev hook")) {
			console.log("  .config/wt.toml already has wtdev hooks");
		} else {
			writeFileSync(wtTomlPath, `${existing.trimEnd()}\n\n${WT_HOOKS}`);
			console.log("  Updated .config/wt.toml with wtdev hooks");
		}
	} else {
		writeFileSync(wtTomlPath, WT_HOOKS);
		console.log("  Created .config/wt.toml with wtdev hooks");
	}

	console.log("\nDone! Run `wtdev gateway start` or `wtdev session` to get started.\n");
}
