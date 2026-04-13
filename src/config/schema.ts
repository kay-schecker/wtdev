export interface ParsedConfig {
  gateway: {
    apps?: string;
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
    if (typeof gw.apps === "string") config.gateway.apps = gw.apps;
    const builtins = gw.builtins as Record<string, unknown> | undefined;
    if (builtins) {
      if (typeof builtins.diffity === "boolean")
        config.gateway.builtins.diffity = builtins.diffity;
      if (typeof builtins["diffity-base"] === "string")
        config.gateway.builtins["diffity-base"] = builtins["diffity-base"];
    }
  }

  const tmux = raw.tmux as Record<string, unknown> | undefined;
  if (tmux) {
    config.tmux = {
      layout: tmux.layout === "minimal" ? "minimal" : "full",
      "dev-command":
        typeof tmux["dev-command"] === "string"
          ? tmux["dev-command"]
          : undefined,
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
