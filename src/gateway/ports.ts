import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { parse as parseTOML, stringify as stringifyTOML } from "smol-toml";

const PORTS_FILE = ".config/wtdev.ports.toml";

interface PortMap {
	gateway?: number;
	[app: string]: number | undefined;
}

/**
 * Read persisted port assignments from .config/wtdev.ports.toml
 */
export function readPorts(projectRoot: string): PortMap {
	const filePath = join(projectRoot, PORTS_FILE);
	if (!existsSync(filePath)) return {};
	try {
		const raw = parseTOML(readFileSync(filePath, "utf-8"));
		return (raw.ports ?? {}) as PortMap;
	} catch {
		return {};
	}
}

/**
 * Persist port assignments to .config/wtdev.ports.toml
 */
export function writePorts(
	projectRoot: string,
	gatewayPort: number,
	appPorts: Map<string, number>,
): void {
	const filePath = join(projectRoot, PORTS_FILE);
	mkdirSync(dirname(filePath), { recursive: true });

	const ports: Record<string, number> = { gateway: gatewayPort };
	for (const [name, port] of appPorts) {
		ports[name] = port;
	}

	writeFileSync(filePath, stringifyTOML({ ports }));
}

/**
 * Get the persisted port for a given key, or undefined if not set.
 */
export function getPersistedPort(
	portMap: PortMap,
	key: string,
): number | undefined {
	return portMap[key];
}
