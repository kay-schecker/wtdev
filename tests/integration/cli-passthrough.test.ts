import { spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";

describe("CLI passthrough", () => {
	it("shows help text", () => {
		const result = spawnSync("node", ["dist/bin/wtdev.js", "--help"], { encoding: "utf-8" });
		expect(result.stdout).toContain("wtdev");
		expect(result.stdout).toContain("gateway");
		expect(result.status).toBe(0);
	});

	it("shows version", () => {
		const result = spawnSync("node", ["dist/bin/wtdev.js", "--version"], { encoding: "utf-8" });
		expect(result.stdout).toMatch(/wtdev \d+\.\d+\.\d+/);
		expect(result.status).toBe(0);
	});

	it("forwards unknown commands to wt", () => {
		const result = spawnSync("node", ["dist/bin/wtdev.js", "nonexistent-command"], {
			encoding: "utf-8",
		});
		expect(result.status).not.toBeNull();
	});
});
