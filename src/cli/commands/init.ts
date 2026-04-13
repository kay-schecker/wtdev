import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { detectProjectType } from "../../config/detect.js";

const DEFAULT_SKILLS = [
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

	const gw = (await ask(rl, "Configure dev gateway? (Y/n) ")).trim();
	const wantGw = gw === "" || gw.toLowerCase() === "y";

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
	if (wantGw) lines.push("[gateway]", 'apps = ".config/gateway.mjs"', "");
	if (wantTm) lines.push("[tmux]", `layout = "${layout}"`, "");
	lines.push("[skills]", "recommend = [", ...DEFAULT_SKILLS.map((s) => `    "${s}",`), "]");
	writeFileSync(join(root, ".config/wtdev.toml"), `${lines.join("\n")}\n`);
	console.log("  Created .config/wtdev.toml");

	// gateway.mjs
	if (wantGw && !existsSync(join(root, ".config/gateway.mjs"))) {
		writeFileSync(join(root, ".config/gateway.mjs"), "export default {\n    apps: [],\n};\n");
		console.log("  Created .config/gateway.mjs");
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
