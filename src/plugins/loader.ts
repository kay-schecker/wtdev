import type { WtdevPlugin } from "../types.js";

export interface PluginRef {
  name: string;
  packageName: string;
}

export function resolvePluginPackages(
  plugins: Record<string, string>,
): PluginRef[] {
  return Object.entries(plugins).map(([name, packageName]) => ({
    name,
    packageName,
  }));
}

export async function loadPlugin(packageName: string): Promise<WtdevPlugin> {
  const module = await import(packageName);
  if (!module.default?.name) throw new Error(`Plugin ${packageName} invalid`);
  return module.default;
}
