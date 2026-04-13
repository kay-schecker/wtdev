import type { WtdevPlugin, PluginCommand, HookEvent, HookContext } from "../types.js";
import type { ManagedApp } from "../gateway/processes.js";

export class PluginRegistry {
  #commands = new Map<string, PluginCommand>();
  #gatewayApps: ManagedApp[] = [];
  #hooks = new Map<HookEvent, Array<(ctx: HookContext) => Promise<void>>>();
  #plugins: WtdevPlugin[] = [];

  register(plugin: WtdevPlugin): void {
    this.#plugins.push(plugin);
    if (plugin.commands)
      for (const [n, c] of Object.entries(plugin.commands))
        this.#commands.set(n, c);
    if (plugin.gateway) {
      const apps = Array.isArray(plugin.gateway)
        ? plugin.gateway
        : [plugin.gateway];
      for (const a of apps) this.#gatewayApps.push(a as ManagedApp);
    }
    if (plugin.hooks)
      for (const [e, h] of Object.entries(plugin.hooks)) {
        if (!h) continue;
        const ev = e as HookEvent;
        if (!this.#hooks.has(ev)) this.#hooks.set(ev, []);
        this.#hooks.get(ev)!.push(h);
      }
  }

  getCommand(name: string): PluginCommand | undefined {
    return this.#commands.get(name);
  }

  listCommands(): Array<{ name: string; description: string }> {
    return Array.from(this.#commands.entries()).map(([n, c]) => ({
      name: n,
      description: c.description,
    }));
  }

  getGatewayApps(): ManagedApp[] {
    return this.#gatewayApps;
  }

  async runHooks(event: HookEvent, context: HookContext): Promise<void> {
    for (const h of this.#hooks.get(event) ?? []) await h(context);
  }

  getPlugins(): WtdevPlugin[] {
    return this.#plugins;
  }
}
