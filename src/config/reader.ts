import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parse as parseTOML, stringify as stringifyTOML } from "smol-toml";
import { type ParsedConfig, defaultConfig, parseConfig } from "./schema.js";

const PROJECT_CONFIG_PATH = ".config/wtdev.toml";
const USER_CONFIG_PATH = join(process.env.HOME ?? "", ".config/wtdev/config.toml");

export function readProjectConfig(projectRoot: string): ParsedConfig {
	const configPath = join(projectRoot, PROJECT_CONFIG_PATH);
	if (!existsSync(configPath)) return defaultConfig();
	const raw = parseTOML(readFileSync(configPath, "utf-8"));
	return parseConfig(raw as Record<string, unknown>);
}

export function readUserConfig(): ParsedConfig {
	if (!existsSync(USER_CONFIG_PATH)) return defaultConfig();
	const raw = parseTOML(readFileSync(USER_CONFIG_PATH, "utf-8"));
	return parseConfig(raw as Record<string, unknown>);
}

export function mergeConfigs(user: ParsedConfig, project: ParsedConfig): ParsedConfig {
	return {
		gateway: {
			apps: project.gateway.apps ?? user.gateway.apps,
			port: project.gateway.port ?? user.gateway.port,
			builtins: { ...user.gateway.builtins, ...project.gateway.builtins },
		},
		tmux: project.tmux ?? user.tmux,
		plugins: { ...user.plugins, ...project.plugins },
		skills: {
			recommend:
				project.skills.recommend.length > 0 ? project.skills.recommend : user.skills.recommend,
		},
	};
}

export function loadConfig(projectRoot: string): ParsedConfig {
	const user = readUserConfig();
	const project = readProjectConfig(projectRoot);
	return mergeConfigs(user, project);
}

/**
 * Persist the gateway port into .config/wtdev.toml so it stays stable across restarts.
 * Only writes if the port is not already set or differs.
 */
export function persistGatewayPort(projectRoot: string, port: number): void {
	const configPath = join(projectRoot, PROJECT_CONFIG_PATH);
	if (!existsSync(configPath)) return;

	const raw = parseTOML(readFileSync(configPath, "utf-8")) as Record<string, unknown>;
	const gw = (raw.gateway ?? {}) as Record<string, unknown>;

	if (gw.port === port) return; // already correct

	gw.port = port;
	raw.gateway = gw;
	writeFileSync(configPath, stringifyTOML(raw));
}
