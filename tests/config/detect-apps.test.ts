import { afterEach, describe, expect, it } from "vitest";
import { detectApps } from "../../src/config/detect.js";
import { existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const TMP = join(import.meta.dirname, "../../.tmp-test-detect");

function setup(structure: Record<string, string>): void {
	for (const [path, content] of Object.entries(structure)) {
		const fullPath = join(TMP, path);
		mkdirSync(join(fullPath, ".."), { recursive: true });
		writeFileSync(fullPath, content);
	}
}

describe("detectApps", () => {
	afterEach(() => {
		if (existsSync(TMP)) rmSync(TMP, { recursive: true });
	});

	it("detects apps in a pnpm monorepo", () => {
		setup({
			"pnpm-workspace.yaml": "packages:\n  - apps/*\n",
			"apps/portal/package.json": JSON.stringify({
				name: "@myorg/portal",
				scripts: { dev: "vite" },
			}),
			"apps/api/package.json": JSON.stringify({
				name: "@myorg/api",
				scripts: { dev: "node server.js" },
			}),
			"apps/shared/package.json": JSON.stringify({
				name: "@myorg/shared",
				scripts: { build: "tsc" },
				// no dev script → should not be detected
			}),
		});

		const apps = detectApps(TMP);
		expect(apps).toHaveLength(2);

		const names = apps.map((a) => a.name).sort();
		expect(names).toEqual(["api", "portal"]);

		const portal = apps.find((a) => a.name === "portal")!;
		expect(portal.cwd).toBe("apps/portal");
		expect(portal.command).toBe("pnpm");
		expect(portal.args).toEqual(["dev"]);
		expect(portal.portEnv).toBe("PORT");
	});

	it("detects single npm project", () => {
		setup({
			"package.json": JSON.stringify({
				name: "my-app",
				scripts: { dev: "vite" },
			}),
		});

		const apps = detectApps(TMP);
		expect(apps).toHaveLength(1);
		expect(apps[0].name).toBe("my-app");
		expect(apps[0].command).toBe("npm");
		expect(apps[0].args).toEqual(["run", "dev"]);
	});

	it("returns empty when no dev scripts found", () => {
		setup({
			"pnpm-workspace.yaml": "packages:\n  - apps/*\n",
			"apps/lib/package.json": JSON.stringify({
				name: "lib",
				scripts: { build: "tsc" },
			}),
		});

		expect(detectApps(TMP)).toHaveLength(0);
	});

	it("returns empty for empty directory", () => {
		mkdirSync(TMP, { recursive: true });
		expect(detectApps(TMP)).toHaveLength(0);
	});

	it("strips npm scope from package name", () => {
		setup({
			"package.json": JSON.stringify({
				name: "@graphpilot/web",
				scripts: { dev: "next dev" },
			}),
		});

		const apps = detectApps(TMP);
		expect(apps[0].name).toBe("web");
	});
});
