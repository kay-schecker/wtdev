export type {
	WtdevPlugin,
	WtdevConfig,
	GatewayApp,
	HookContext,
	HookEvent,
	PluginCommand,
	SkillRecommendation,
	SetupContext,
	AppStatus,
} from "./types.js";

import type { WtdevPlugin } from "./types.js";

export function definePlugin(plugin: WtdevPlugin): WtdevPlugin {
	return plugin;
}
