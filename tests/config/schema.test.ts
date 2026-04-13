import { describe, expect, it } from "vitest";
import { defaultConfig, parseConfig } from "../../src/config/schema.js";

describe("parseConfig", () => {
	it("returns defaults for empty input", () => {
		const config = parseConfig({});
		expect(config.gateway.builtins.diffity).toBe(true);
		expect(config.gateway.builtins["diffity-base"]).toBe("main");
	});

	it("parses gateway apps as string (file path)", () => {
		const config = parseConfig({
			gateway: { apps: ".config/gateway.mjs" },
		});
		expect(config.gateway.apps).toBe(".config/gateway.mjs");
	});

	it("parses gateway apps as inline array", () => {
		const config = parseConfig({
			gateway: {
				apps: [
					{ name: "My App", command: "node", args: ["server.js"], "ready-pattern": "listening" },
				],
			},
		});
		expect(Array.isArray(config.gateway.apps)).toBe(true);
		const apps = config.gateway.apps as Array<{ name: string }>;
		expect(apps[0].name).toBe("My App");
	});

	it("parses gateway port", () => {
		const config = parseConfig({
			gateway: { port: 8080 },
		});
		expect(config.gateway.port).toBe(8080);
	});

	it("gateway port is undefined by default", () => {
		const config = parseConfig({});
		expect(config.gateway.port).toBeUndefined();
	});

	it("parses tmux config when present", () => {
		const config = parseConfig({ tmux: { layout: "minimal" } });
		expect(config.tmux).toBeDefined();
		expect(config.tmux?.layout).toBe("minimal");
	});

	it("tmux is undefined when not in config", () => {
		const config = parseConfig({});
		expect(config.tmux).toBeUndefined();
	});

	it("parses skills with string shorthand as auto=true", () => {
		const config = parseConfig({
			skills: { recommend: ["foo/bar@baz"] },
		});
		expect(config.skills.recommend).toEqual([{ name: "foo/bar@baz", auto: true }]);
	});

	it("parses skills with object form", () => {
		const config = parseConfig({
			skills: { recommend: [{ name: "foo/bar@baz", auto: false }] },
		});
		expect(config.skills.recommend).toEqual([{ name: "foo/bar@baz", auto: false }]);
	});

	it("defaults auto to true in object form", () => {
		const config = parseConfig({
			skills: { recommend: [{ name: "foo/bar@baz" }] },
		});
		expect(config.skills.recommend[0].auto).toBe(true);
	});
});

describe("defaultConfig", () => {
	it("has sensible defaults", () => {
		const config = defaultConfig();
		expect(config.gateway.builtins.diffity).toBe(true);
		expect(config.skills.recommend).toEqual([]);
	});
});
