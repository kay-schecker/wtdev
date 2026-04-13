import http from "node:http";
import { afterEach, describe, expect, it } from "vitest";
import { createGatewayProxy } from "../../src/gateway/proxy.js";

function request(
	port: number,
	host: string,
	path = "/",
): Promise<{ status: number; body: string }> {
	return new Promise((resolve, reject) => {
		const req = http.request({ host: "127.0.0.1", port, path, headers: { host } }, (res) => {
			let body = "";
			res.on("data", (chunk) => {
				body += chunk;
			});
			res.on("end", () => resolve({ status: res.statusCode ?? 0, body }));
		});
		req.on("error", reject);
		req.end();
	});
}

describe("gateway E2E", () => {
	let proxyServer: http.Server | undefined;
	let backendServer: http.Server | undefined;

	afterEach(() => {
		proxyServer?.close();
		backendServer?.close();
	});

	it("full proxy cycle: start backend → proxy → request → response", async () => {
		backendServer = http.createServer((_req, res) => {
			res.writeHead(200, { "Content-Type": "application/json" });
			res.end(JSON.stringify({ message: "hello" }));
		});
		await new Promise<void>((resolve) => backendServer?.listen(0, resolve));
		const backendPort = (backendServer?.address() as { port: number }).port;

		const backends = new Map([["api", backendPort]]);
		proxyServer = createGatewayProxy({ port: 0, backends });
		await new Promise<void>((resolve) => proxyServer?.on("listening", resolve));
		const proxyPort = (proxyServer?.address() as { port: number }).port;

		// Request via subdomain
		const { status, body } = await request(proxyPort, `api.localhost:${proxyPort}`);
		expect(status).toBe(200);
		const parsed = JSON.parse(body) as { message: string };
		expect(parsed.message).toBe("hello");

		// Dashboard
		const { status: dashStatus, body: dashBody } = await request(
			proxyPort,
			`localhost:${proxyPort}`,
		);
		expect(dashStatus).toBe(200);
		expect(dashBody).toContain("api");
	});
}, 15_000);
