export interface InlineApp {
	name: string;
	command: string;
	args: string[];
	cwd?: string;
	"port-env"?: string;
	"port-arg"?: string;
	"ready-pattern": string;
	"default-path"?: string;
}

export interface ParsedConfig {
	gateway: {
		/** Either a path to a JS/MJS file, or inline app definitions */
		apps?: string | InlineApp[];
		port?: number;
		builtins: {
			diffity: boolean;
			"diffity-base": string;
		};
	};
	tmux?: {
		layout: "full" | "minimal";
		"dev-command"?: string;
	};
	plugins: Record<string, string>;
	skills: {
		recommend: Array<{ name: string; auto: boolean }>;
	};
}

export function defaultConfig(): ParsedConfig {
	return {
		gateway: {
			builtins: {
				diffity: true,
				"diffity-base": "main",
			},
		},
		plugins: {},
		skills: { recommend: [] },
	};
}

export function parseConfig(raw: Record<string, unknown>): ParsedConfig {
	const config = defaultConfig();

	const gw = raw.gateway as Record<string, unknown> | undefined;
	if (gw) {
		if (typeof gw.apps === "string") {
			config.gateway.apps = gw.apps;
		} else if (Array.isArray(gw.apps)) {
			config.gateway.apps = gw.apps.map((app: Record<string, unknown>) => ({
				name: String(app.name ?? ""),
				command: String(app.command ?? ""),
				args: Array.isArray(app.args) ? app.args.map(String) : [],
				cwd: typeof app.cwd === "string" ? app.cwd : undefined,
				"port-env": typeof app["port-env"] === "string" ? app["port-env"] : undefined,
				"port-arg": typeof app["port-arg"] === "string" ? app["port-arg"] : undefined,
				"ready-pattern": String(app["ready-pattern"] ?? ""),
				"default-path": typeof app["default-path"] === "string" ? app["default-path"] : undefined,
			}));
		}
		if (typeof gw.port === "number") config.gateway.port = gw.port;
		const builtins = gw.builtins as Record<string, unknown> | undefined;
		if (builtins) {
			if (typeof builtins.diffity === "boolean") config.gateway.builtins.diffity = builtins.diffity;
			if (typeof builtins["diffity-base"] === "string")
				config.gateway.builtins["diffity-base"] = builtins["diffity-base"];
		}
	}

	const tmux = raw.tmux as Record<string, unknown> | undefined;
	if (tmux) {
		config.tmux = {
			layout: tmux.layout === "minimal" ? "minimal" : "full",
			"dev-command": typeof tmux["dev-command"] === "string" ? tmux["dev-command"] : undefined,
		};
	}

	const plugins = raw.plugins as Record<string, string> | undefined;
	if (plugins) config.plugins = plugins;

	const skills = raw.skills as Record<string, unknown> | undefined;
	if (skills && Array.isArray(skills.recommend)) {
		config.skills.recommend = skills.recommend.map((entry: unknown) => {
			if (typeof entry === "string") return { name: entry, auto: true };
			const obj = entry as { name: string; auto?: boolean };
			return { name: obj.name, auto: obj.auto ?? true };
		});
	}

	return config;
}
