import { loadConfig } from "../../config/reader.js";
import { startGateway, stopGateway } from "../../gateway/index.js";
import { resolvePluginPackages, loadPlugin } from "../../plugins/loader.js";
import { PluginRegistry } from "../../plugins/registry.js";
import type { HookEvent, HookContext } from "../../types.js";

const HOOK_EVENTS: HookEvent[] = [
	"pre-start",
	"post-start",
	"post-switch",
	"pre-commit",
	"pre-merge",
	"post-merge",
	"pre-remove",
];

/**
 * Called by Worktrunk hooks: `wtdev hook <event>`
 * Env vars from Worktrunk: WT_BRANCH, WT_WORKTREE_PATH, WT_REPO_PATH, WT_REPO
 */
export async function hookCommand(args: string[]): Promise<void> {
	const event = args[0] as HookEvent;
	if (!event || !HOOK_EVENTS.includes(event)) {
		console.error(`Unknown hook event: ${event}`);
		console.error(`Valid events: ${HOOK_EVENTS.join(", ")}`);
		process.exit(1);
	}

	const projectRoot = process.env.WT_REPO_PATH ?? process.cwd();
	const config = loadConfig(projectRoot);

	const context: HookContext = {
		branch: process.env.WT_BRANCH ?? "",
		worktreePath: process.env.WT_WORKTREE_PATH ?? process.cwd(),
		repoPath: projectRoot,
		repo: process.env.WT_REPO ?? "",
		event,
	};

	// Built-in gateway behavior
	if (event === "post-switch" && config.gateway.apps) {
		// Start gateway in background (detached)
		try {
			const { spawn } = await import("node:child_process");
			spawn("wtdev", ["gateway", "start"], {
				cwd: context.worktreePath,
				detached: true,
				stdio: "ignore",
			}).unref();
		} catch {
			// wtdev might not be in PATH yet, ignore
		}
	}

	if (event === "pre-remove") {
		stopGateway(context.worktreePath);
	}

	// Load and run plugin hooks
	const registry = new PluginRegistry();
	const pluginRefs = resolvePluginPackages(config.plugins);
	for (const ref of pluginRefs) {
		try {
			const plugin = await loadPlugin(ref.packageName);
			registry.register(plugin);
		} catch (err) {
			console.error(`Failed to load plugin ${ref.packageName}:`, err);
		}
	}

	await registry.runHooks(event, context);
}
