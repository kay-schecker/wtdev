import { existsSync, mkdirSync, readFileSync, unlinkSync, watch, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type { ParsedConfig, InlineApp } from "../config/schema.js";
import { persistGatewayPort } from "../config/reader.js";
import type { AppStatus } from "../types.js";
import { getBuiltinApps } from "./builtins.js";
import { type ManagedApp, startProcesses } from "./processes.js";
import { createGatewayProxy } from "./proxy.js";
import { slugify } from "./slugify.js";

const WTDEV_DIR = ".wtdev";

export interface GatewayInstance {
	port: number;
	statuses: () => AppStatus[];
	shutdown: () => Promise<void>;
	/** Watch config files and auto-restart processes on change. Call the returned function to stop watching. */
	watchConfig: () => () => void;
}

export async function startGateway(
	projectRoot: string,
	config: ParsedConfig,
	options: { port?: number; apps?: string[] },
): Promise<GatewayInstance> {
	const wtdevDir = join(projectRoot, WTDEV_DIR);
	mkdirSync(wtdevDir, { recursive: true });

	// Determine gateway port: CLI flag > config > random
	const getPortFn = (await import("get-port")).default;
	const configPort = config.gateway.port;
	let gatewayPort: number;
	if (options.port) {
		gatewayPort = options.port;
	} else if (configPort) {
		// Use the configured port directly — don't let get-port pick a different one
		gatewayPort = configPort;
	} else {
		gatewayPort = await getPortFn();
	}

	// Track our own writes so the watcher can ignore them
	let selfWriting = false;

	// Persist port only on first start (no port configured yet)
	if (!config.gateway.port) {
		selfWriting = true;
		persistGatewayPort(projectRoot, gatewayPort);
		// Reset after a delay so the watcher's debounce window passes
		setTimeout(() => { selfWriting = false; }, 1000);
	}

	// Mutable state — updated on reload
	let currentApps: ManagedApp[] = [];
	let currentProcessResult: Awaited<ReturnType<typeof startProcesses>> | null = null;

	// Shared backends map — proxy reads from this, we swap its contents on reload
	const backends = new Map<string, number>();
	const defaultPaths = new Map<string, string>();

	const getStatuses = (): AppStatus[] =>
		currentApps.map((app) => {
			const slug = slugify(app.name);
			return {
				name: app.name,
				port: currentProcessResult?.ports.get(slug) ?? 0,
				status: currentProcessResult?.statuses.get(slug) ?? "starting",
				url: `http://${slug}.localhost:${gatewayPort}`,
			};
		});

	// Start proxy once — it keeps running across reloads
	const server = createGatewayProxy({
		port: gatewayPort,
		backends,
		defaultPaths,
		getStatuses,
	});

	// (Re)load config and (re)start processes
	async function reload(cfg: ParsedConfig): Promise<void> {
		// Stop existing processes
		if (currentProcessResult) {
			await currentProcessResult.shutdown();
		}

		// Collect apps
		const builtinApps = getBuiltinApps(cfg.gateway.builtins);
		const projectApps = await resolveApps(projectRoot, cfg.gateway.apps);
		let allApps = [...builtinApps, ...projectApps];
		if (options.apps) {
			allApps = allApps.filter((app) => options.apps?.includes(app.name));
		}
		currentApps = allApps;

		// Start processes
		currentProcessResult = await startProcesses(allApps, {
			logDir: join(wtdevDir, "logs"),
		});

		// Update shared backends map (proxy reads from this)
		backends.clear();
		for (const [name, port] of currentProcessResult.ports) {
			backends.set(name, port);
		}

		defaultPaths.clear();
		for (const app of allApps) {
			const slug = slugify(app.name);
			if (app.defaultPath) defaultPaths.set(slug, app.defaultPath);
		}

		// Write state files
		writeFileSync(join(wtdevDir, "gateway.pid"), String(process.pid));
		writePortRegistry(wtdevDir, gatewayPort, currentProcessResult.ports);
	}

	// Initial start
	await reload(config);

	// Watch config files for changes
	function watchConfig(): () => void {
		const watchers: ReturnType<typeof watch>[] = [];
		const filesToWatch = [
			join(projectRoot, ".config/wtdev.toml"),
			typeof config.gateway.apps === "string" ? resolve(projectRoot, config.gateway.apps) : null,
		].filter((f): f is string => f !== null && existsSync(f));

		let debounceTimer: ReturnType<typeof setTimeout> | null = null;

		for (const filePath of filesToWatch) {
			const watcher = watch(filePath, () => {
				// Ignore our own writes (e.g. persisting the port)
				if (selfWriting) return;
				// Debounce — editors often fire multiple events
				if (debounceTimer) clearTimeout(debounceTimer);
				debounceTimer = setTimeout(async () => {
					console.log(`\n  Config changed: ${filePath}`);
					console.log("  Reloading gateway...\n");
					try {
						const { loadConfig } = await import("../config/reader.js");
						const newConfig = loadConfig(projectRoot);
						await reload(newConfig);
						for (const app of getStatuses()) {
							console.log(`  ${app.name}: ${app.url}`);
						}
						console.log();
					} catch (err) {
						console.error("  Reload failed:", err);
					}
				}, 500);
			});
			watchers.push(watcher);
		}

		return () => {
			if (debounceTimer) clearTimeout(debounceTimer);
			for (const w of watchers) w.close();
		};
	}

	const shutdown = async (): Promise<void> => {
		server.close();
		if (currentProcessResult) await currentProcessResult.shutdown();
		try {
			unlinkSync(join(wtdevDir, "gateway.pid"));
		} catch {}
	};

	return { port: gatewayPort, statuses: getStatuses, shutdown, watchConfig };
}

/**
 * Resolve apps from config: string → load JS file, array → inline TOML definitions.
 */
async function resolveApps(
	root: string,
	apps: string | InlineApp[] | undefined,
): Promise<ManagedApp[]> {
	if (!apps) return [];

	// String → path to JS/MJS module
	if (typeof apps === "string") {
		const fullPath = resolve(root, apps);
		if (!existsSync(fullPath)) return [];
		try {
			const module = await import(fullPath);
			const config = module.default;
			return (config.apps ?? []).map((app: ManagedApp) => ({
				...app,
				cwd: app.cwd ? resolve(root, app.cwd) : root,
			}));
		} catch (err) {
			console.error(`Failed to load gateway apps from ${fullPath}:`, err);
			return [];
		}
	}

	// Array → inline TOML definitions (ready-pattern is string, convert to RegExp)
	return apps.map((app) => ({
		name: app.name,
		command: app.command,
		args: app.args,
		cwd: app.cwd ? resolve(root, app.cwd) : root,
		portEnv: app["port-env"],
		portArg: app["port-arg"],
		readyPattern: new RegExp(app["ready-pattern"], "i"),
		defaultPath: app["default-path"],
	}));
}

function writePortRegistry(
	wtdevDir: string,
	gatewayPort: number,
	ports: Map<string, number>,
): void {
	const lines = [`GATEWAY_PORT=${gatewayPort}`];
	for (const [name, port] of ports) {
		lines.push(`${name.toUpperCase().replace(/-/g, "_")}_PORT=${port}`);
	}
	writeFileSync(join(wtdevDir, "gateway.env"), `${lines.join("\n")}\n`);
}

export function stopGateway(projectRoot: string): boolean {
	return signalGateway(projectRoot, "SIGTERM");
}

export function killGateway(projectRoot: string): boolean {
	return signalGateway(projectRoot, "SIGKILL");
}

function signalGateway(projectRoot: string, signal: NodeJS.Signals): boolean {
	const pidPath = join(projectRoot, WTDEV_DIR, "gateway.pid");
	if (!existsSync(pidPath)) return false;
	try {
		const pid = Number.parseInt(readFileSync(pidPath, "utf-8").trim(), 10);
		process.kill(pid, signal);
		unlinkSync(pidPath);
		return true;
	} catch {
		return false;
	}
}
