import { spawnSync } from "node:child_process";
import { loadConfig } from "../../config/reader.js";
import { resolvePluginPackages, loadPlugin } from "../../plugins/loader.js";
import { PluginRegistry } from "../../plugins/registry.js";

export async function skillsCommand(subcommand: string | undefined): Promise<void> {
	if (subcommand !== "install") {
		console.error("Usage: wtdev skills install");
		process.exit(1);
	}

	const projectRoot = process.cwd();
	const config = loadConfig(projectRoot);

	// Collect skills from config
	const allSkills = new Map<string, boolean>(); // name → auto
	for (const s of config.skills.recommend) {
		allSkills.set(s.name, s.auto);
	}

	// Collect skills from plugins
	const registry = new PluginRegistry();
	for (const ref of resolvePluginPackages(config.plugins)) {
		try {
			registry.register(await loadPlugin(ref.packageName));
		} catch {}
	}
	for (const s of registry.getSkills()) {
		if (!allSkills.has(s.name)) {
			allSkills.set(s.name, s.auto);
		}
	}

	if (allSkills.size === 0) {
		console.log("No recommended skills configured.");
		return;
	}

	const auto = [...allSkills.entries()].filter(([, a]) => a);
	const manual = [...allSkills.entries()].filter(([, a]) => !a);

	if (auto.length > 0) {
		console.log("Installing skills...");
		for (const [name] of auto) {
			const r = spawnSync("npx", ["skills", "add", name, "-g", "-y"], {
				stdio: "inherit",
			});
			console.log(r.status === 0 ? `  ✓ ${name}` : `  ✗ ${name} (failed)`);
		}
	}

	if (manual.length > 0) {
		console.log("\nRecommended (install manually):");
		for (const [name] of manual) console.log(`  npx skills add ${name} -g -y`);
	}

	console.log(`\nDone. ${auto.length} skill(s) installed.`);
}
