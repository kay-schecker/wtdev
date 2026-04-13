import { describe, expect, it, afterEach } from "vitest";
import { startProcesses, type ManagedApp } from "../../src/gateway/processes.js";

describe("startProcesses", () => {
  let cleanup: (() => Promise<void>) | undefined;

  afterEach(async () => {
    await cleanup?.();
  });

  it("starts a process and detects readiness", async () => {
    const apps: ManagedApp[] = [
      {
        name: "echo-server",
        command: "node",
        args: ["-e", `
          const http = require('http');
          const port = process.env.PORT;
          http.createServer((_, res) => { res.end('ok'); }).listen(port, () => {
            console.log('listening on port ' + port);
          });
        `],
        portEnv: "PORT",
        readyPattern: /listening on port/i,
      },
    ];

    const result = await startProcesses(apps, { logDir: undefined });
    cleanup = result.shutdown;

    // Wait for readiness detection
    await new Promise((r) => setTimeout(r, 2000));

    expect(result.ports.size).toBe(1);
    expect(result.ports.has("echo-server")).toBe(true);
    expect(result.statuses.get("echo-server")).toBe("ready");
  });

  it("marks process as crashed on early exit", async () => {
    const apps: ManagedApp[] = [
      {
        name: "crasher",
        command: "node",
        args: ["-e", "process.exit(1)"],
        readyPattern: /never/,
      },
    ];

    const result = await startProcesses(apps, { logDir: undefined });
    cleanup = result.shutdown;

    // Wait for crash detection
    await new Promise((r) => setTimeout(r, 1500));
    expect(result.statuses.get("crasher")).toBe("crashed");
  });

  it("returns empty result for no apps", async () => {
    const result = await startProcesses([], { logDir: undefined });
    cleanup = result.shutdown;
    expect(result.ports.size).toBe(0);
  });
}, 15_000);
