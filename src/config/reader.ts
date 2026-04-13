import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse as parseTOML } from "smol-toml";
import { parseConfig, defaultConfig, type ParsedConfig } from "./schema.js";

const PROJECT_CONFIG_PATH = ".config/wtdev.toml";
const USER_CONFIG_PATH = join(
  process.env.HOME ?? "",
  ".config/wtdev/config.toml",
);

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

export function mergeConfigs(
  user: ParsedConfig,
  project: ParsedConfig,
): ParsedConfig {
  return {
    gateway: {
      apps: project.gateway.apps ?? user.gateway.apps,
      builtins: { ...user.gateway.builtins, ...project.gateway.builtins },
    },
    tmux: project.tmux ?? user.tmux,
    plugins: { ...user.plugins, ...project.plugins },
    skills: {
      recommend:
        project.skills.recommend.length > 0
          ? project.skills.recommend
          : user.skills.recommend,
    },
  };
}

export function loadConfig(projectRoot: string): ParsedConfig {
  const user = readUserConfig();
  const project = readProjectConfig(projectRoot);
  return mergeConfigs(user, project);
}
