export interface GatewayApp {
	name: string;
	command: string;
	args: string[];
	cwd?: string;
	portEnv?: string;
	portArg?: string;
	readyPattern: RegExp;
	defaultPath?: string;
}

export type HookEvent =
	| "pre-start"
	| "post-start"
	| "post-switch"
	| "pre-commit"
	| "pre-merge"
	| "post-merge"
	| "pre-remove";

export interface HookContext {
	branch: string;
	worktreePath: string;
	repoPath: string;
	repo: string;
	event: string;
}

export interface PluginCommand {
	handler: (args: string[]) => Promise<void>;
	description: string;
	completions?: () => string[];
}

export interface SetupContext {
	projectRoot: string;
	config: Record<string, unknown>;
}

export interface SkillRecommendation {
	name: string;
	auto?: boolean;
}

export interface WtdevPlugin {
	name: string;
	commands?: Record<string, PluginCommand>;
	gateway?: GatewayApp | GatewayApp[];
	hooks?: Partial<Record<HookEvent, (context: HookContext) => Promise<void>>>;
	skills?: Array<string | SkillRecommendation>;
	setup?: (context: SetupContext) => Promise<void>;
}

export interface WtdevConfig {
	gateway?: {
		apps?: string;
		builtins?: {
			diffity?: boolean;
			"diffity-base"?: string;
		};
	};
	tmux?: {
		layout?: "full" | "minimal";
		"dev-command"?: string;
	};
	plugins?: Record<string, string>;
	skills?: {
		recommend?: Array<string | { name: string; auto?: boolean }>;
	};
}

export interface AppStatus {
	name: string;
	port: number;
	status: "starting" | "ready" | "crashed" | "stopped";
	url: string;
}
