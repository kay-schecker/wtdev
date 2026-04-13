import type { ManagedApp } from "./processes.js";

export interface BuiltinConfig {
  diffity: boolean;
  "diffity-base": string;
}

export function getBuiltinApps(config: BuiltinConfig): ManagedApp[] {
  const apps: ManagedApp[] = [];

  if (config.diffity) {
    apps.push({
      name: "diff",
      command: "npx",
      args: [
        "diffity",
        "--no-open",
        "--dark",
        "--base",
        config["diffity-base"],
      ],
      portArg: "--port",
      readyPattern: /localhost:/i,
      defaultPath: `/diff?ref=${config["diffity-base"]}&theme=dark`,
    });
  }

  return apps;
}
