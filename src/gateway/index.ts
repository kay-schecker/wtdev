import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type { ParsedConfig } from "../config/schema.js";
import type { AppStatus } from "../types.js";
import { getBuiltinApps } from "./builtins.js";
import { readPorts, writePorts, getPersistedPort } from "./ports.js";
import { type ManagedApp, startProcesses } from "./processes.js";
import { createGatewayProxy } from "./proxy.js";
import { slugify } from "./slugify.js";

const WTDEV_DIR = ".wtdev";

export interface GatewayInstance {
	port: number;
	statuses: () => AppStatus[];
	shutdown: () => Promise<void>;
}

export async function startGateway(
	projectRoot: string,
	config: ParsedConfig,
	options: { port?: number; apps?: string[] },
): Promise<GatewayInstance> {
	const wtdevDir = join(projectRoot, WTDEV_DIR);
	mkdirSync(wtdevDir, { recursive: true });

	// Collect apps: builtins + project + plugins
	const builtinApps = getBuiltinApps(config.gateway.builtins);
	const projectApps = await loadProjectApps(projectRoot, config.gateway.apps);
	let allApps = [...builtinApps, ...projectApps];

	// Filter if --apps specified
	if (options.apps) {
		allApps = allApps.filter((app) => options.apps?.includes(app.name));
	}

	// Load persisted ports for stable URLs across restarts
	const persistedPorts = readPorts(projectRoot);
	const persistedAppPorts = new Map<string, number>();
	for (const app of allApps) {
		const slug = slugify(app.name);
		const p = getPersistedPort(persistedPorts, slug);
		if (p) persistedAppPorts.set(slug, p);
	}

	// Start processes
	const processResult = await startProcesses(allApps, {
		logDir: join(wtdevDir, "logs"),
		persistedPorts: persistedAppPorts,
	});

	// Determine gateway port (reuse persisted if available)
	const getPortFn = (await import("get-port")).default;
	const persistedGatewayPort = getPersistedPort(persistedPorts, "gateway");
	const gatewayPort = options.port
		?? (persistedGatewayPort ? await getPortFn({ port: persistedGatewayPort }) : await getPortFn());

	// Persist ports for next startup
	writePorts(projectRoot, gatewayPort, processResult.ports);

	// Write state files
	writeFileSync(join(wtdevDir, "gateway.pid"), String(process.pid));
	writePortRegistry(wtdevDir, gatewayPort, processResult.ports);

	// Build default paths (keyed by slug)
	const defaultPaths = new Map<string, string>();
	for (const app of allApps) {
		const slug = slugify(app.name);
		if (app.defaultPath) defaultPaths.set(slug, app.defaultPath);
	}

	// Start proxy
	const getStatuses = (): AppStatus[] =>
		allApps.map((app) => {
			const slug = slugify(app.name);
			return {
				name: app.name,
				port: processResult.ports.get(slug) ?? 0,
				status: processResult.statuses.get(slug) ?? "starting",
				url: `http://${slug}.localhost:${gatewayPort}`,
			};
		});

	const server = createGatewayProxy({
		port: gatewayPort,
		backends: processResult.ports,
		defaultPaths,
		getStatuses,
	});

	const shutdown = async (): Promise<void> => {
		server.close();
		await processResult.shutdown();
		try {
			unlinkSync(join(wtdevDir, "gateway.pid"));
		} catch {}
	};

	return { port: gatewayPort, statuses: getStatuses, shutdown };
}

async function loadProjectApps(root: string, appsPath: string | undefined): Promise<ManagedApp[]> {
	if (!appsPath) return [];
	const fullPath = resolve(root, appsPath);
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
	const pidPath = join(projectRoot, WTDEV_DIR, "gateway.pid");
	if (!existsSync(pidPath)) return false;
	try {
		const pid = Number.parseInt(readFileSync(pidPath, "utf-8").trim(), 10);
		process.kill(pid, "SIGTERM");
		unlinkSync(pidPath);
		return true;
	} catch {
		return false;
	}
}
