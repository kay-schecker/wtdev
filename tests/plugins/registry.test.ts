import { describe, expect, it } from "vitest";
import { definePlugin } from "../../src/index.js";
import { PluginRegistry } from "../../src/plugins/registry.js";

describe("PluginRegistry", () => {
	it("registers commands", () => {
		const r = new PluginRegistry();
		r.register(
			definePlugin({
				name: "t",
				commands: {
					"t hello": { handler: async () => {}, description: "Hi" },
				},
			}),
		);
		expect(r.getCommand("t hello")).toBeDefined();
	});
	it("collects gateway apps", () => {
		const r = new PluginRegistry();
		r.register(
			definePlugin({
				name: "t",
				gateway: { name: "a", command: "n", args: ["a"], readyPattern: /r/ },
			}),
		);
		expect(r.getGatewayApps()).toHaveLength(1);
	});
	it("collects gateway array", () => {
		const r = new PluginRegistry();
		r.register(
			definePlugin({
				name: "t",
				gateway: [
					{ name: "a", command: "n", args: [], readyPattern: /r/ },
					{ name: "b", command: "n", args: [], readyPattern: /r/ },
				],
			}),
		);
		expect(r.getGatewayApps()).toHaveLength(2);
	});
	it("returns undefined for unknown command", () => {
		expect(new PluginRegistry().getCommand("x")).toBeUndefined();
	});
	it("collects skills from plugins", () => {
		const r = new PluginRegistry();
		r.register(
			definePlugin({
				name: "test",
				skills: ["foo/bar@baz", { name: "other/skill", auto: false }],
			}),
		);
		const skills = r.getSkills();
		expect(skills).toHaveLength(2);
		expect(skills[0]).toEqual({ name: "foo/bar@baz", auto: true });
		expect(skills[1]).toEqual({ name: "other/skill", auto: false });
	});

	it("lists all commands", () => {
		const r = new PluginRegistry();
		r.register(
			definePlugin({
				name: "t",
				commands: {
					a: { handler: async () => {}, description: "A" },
					b: { handler: async () => {}, description: "B" },
				},
			}),
		);
		expect(r.listCommands()).toHaveLength(2);
	});
});
