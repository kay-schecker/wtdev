import { describe, expect, it, afterEach } from "vitest";
import { readPorts, writePorts, getPersistedPort } from "../../src/gateway/ports.js";
import { mkdirSync, rmSync, existsSync } from "node:fs";
import { join } from "node:path";

const TMP_DIR = join(import.meta.dirname, "../../.tmp-test-ports");

describe("port persistence", () => {
	afterEach(() => {
		if (existsSync(TMP_DIR)) rmSync(TMP_DIR, { recursive: true });
	});

	it("returns empty map when no file exists", () => {
		const ports = readPorts(TMP_DIR);
		expect(ports).toEqual({});
	});

	it("writes and reads ports back", () => {
		mkdirSync(TMP_DIR, { recursive: true });
		const appPorts = new Map([
			["portal", 3001],
			["api", 3002],
		]);
		writePorts(TMP_DIR, 8080, appPorts);

		const ports = readPorts(TMP_DIR);
		expect(ports.gateway).toBe(8080);
		expect(ports.portal).toBe(3001);
		expect(ports.api).toBe(3002);
	});

	it("getPersistedPort returns value or undefined", () => {
		const ports = { gateway: 8080, portal: 3001 };
		expect(getPersistedPort(ports, "gateway")).toBe(8080);
		expect(getPersistedPort(ports, "portal")).toBe(3001);
		expect(getPersistedPort(ports, "missing")).toBeUndefined();
	});
});
