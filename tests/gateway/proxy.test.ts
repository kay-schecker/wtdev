import { describe, expect, it, afterEach } from "vitest";
import { createGatewayProxy } from "../../src/gateway/proxy.js";
import http from "node:http";

function waitForListen(server: http.Server): Promise<void> {
  return new Promise((resolve, reject) => {
    if (server.listening) {
      resolve();
      return;
    }
    server.once("listening", resolve);
    server.once("error", reject);
  });
}

function makeRequest(
  port: number,
  host: string,
  path = "/",
): Promise<{ status: number; body: string }> {
  return new Promise((resolve, reject) => {
    const req = http.request({ port, host: "127.0.0.1", path, headers: { host } }, (res) => {
      let body = "";
      res.on("data", (chunk) => (body += chunk));
      res.on("end", () => resolve({ status: res.statusCode!, body }));
    });
    req.on("error", reject);
    req.end();
  });
}

describe("createGatewayProxy", () => {
  let server: http.Server | undefined;

  afterEach(() => {
    server?.close();
  });

  it("serves dashboard on localhost (no subdomain)", async () => {
    const backends = new Map<string, number>();
    server = createGatewayProxy({ port: 0, backends });
    await waitForListen(server);
    const addr = server.address() as { port: number };

    const res = await makeRequest(addr.port, `localhost:${addr.port}`);
    expect(res.status).toBe(200);
    expect(res.body).toContain("Dev Gateway");
  });

  it("returns 404 for unknown subdomain", async () => {
    const backends = new Map<string, number>();
    server = createGatewayProxy({ port: 0, backends });
    await waitForListen(server);
    const addr = server.address() as { port: number };

    const res = await makeRequest(addr.port, `unknown.localhost:${addr.port}`);
    expect(res.status).toBe(404);
    expect(res.body).toContain("Unknown app");
  });

  it("proxies to backend by subdomain", async () => {
    const backend = http.createServer((_req, res) => {
      res.writeHead(200, { "Content-Type": "text/plain" });
      res.end("hello from backend");
    });
    await new Promise<void>((resolve) => backend.listen(0, resolve));
    const backendPort = (backend.address() as { port: number }).port;

    const backends = new Map([["myapp", backendPort]]);
    server = createGatewayProxy({ port: 0, backends });
    await waitForListen(server);
    const addr = server.address() as { port: number };

    const res = await makeRequest(addr.port, `myapp.localhost:${addr.port}`);
    expect(res.status).toBe(200);
    expect(res.body).toBe("hello from backend");

    backend.close();
  });
});
