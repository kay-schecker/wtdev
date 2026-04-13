import { createServer, type Server } from "node:http";
import httpProxy from "http-proxy";
import { generateDashboardHTML } from "./dashboard.js";
import type { AppStatus } from "../types.js";

export interface ProxyConfig {
  port: number;
  backends: Map<string, number>;
  defaultPaths?: Map<string, string>;
  getStatuses?: () => AppStatus[];
}

export function createGatewayProxy(config: ProxyConfig): Server {
  const proxy = httpProxy.createProxyServer({ ws: true, xfwd: true });

  proxy.on("error", (err, _req, res) => {
    console.error(`Proxy error: ${err.message}`);
    if ("writeHead" in res && typeof res.writeHead === "function") {
      res.writeHead(502, { "Content-Type": "text/html" });
      res.end(`<h1>502 Bad Gateway</h1><pre>${err.message}</pre>`);
    }
  });

  const server = createServer((req, res) => {
    const host = req.headers.host ?? "";
    const appName = parseSubdomain(host);

    if (!appName) {
      const port =
        config.port === 0
          ? (server.address() as { port: number }).port
          : config.port;
      const statuses = config.getStatuses?.() ?? appsFromBackends(config.backends, port);
      res.writeHead(200, { "Content-Type": "text/html" });
      res.end(generateDashboardHTML(statuses, port));
      return;
    }

    const backendPort = config.backends.get(appName);
    if (!backendPort) {
      res.writeHead(404, { "Content-Type": "text/plain" });
      res.end(`Unknown app: ${appName}`);
      return;
    }

    const defaultPath = config.defaultPaths?.get(appName);
    if (defaultPath && req.url === "/") {
      res.writeHead(302, { Location: defaultPath });
      res.end();
      return;
    }

    proxy.web(req, res, { target: `http://127.0.0.1:${backendPort}` });
  });

  server.on("upgrade", (req, socket, head) => {
    const host = req.headers.host ?? "";
    const appName = parseSubdomain(host);
    if (!appName) {
      socket.destroy();
      return;
    }
    const backendPort = config.backends.get(appName);
    if (!backendPort) {
      socket.destroy();
      return;
    }
    proxy.ws(req, socket, head, { target: `http://127.0.0.1:${backendPort}` });
  });

  server.listen(config.port, "0.0.0.0");
  return server;
}

function parseSubdomain(host: string): string | null {
  const hostWithoutPort = host.split(":")[0];
  const parts = hostWithoutPort.split(".");
  if (parts.length === 2 && parts[1] === "localhost") return parts[0];
  return null;
}

function appsFromBackends(
  backends: Map<string, number>,
  gatewayPort: number,
): AppStatus[] {
  return Array.from(backends.entries()).map(([name, port]) => ({
    name,
    port,
    status: "ready" as const,
    url: `http://${name}.localhost:${gatewayPort}`,
  }));
}
