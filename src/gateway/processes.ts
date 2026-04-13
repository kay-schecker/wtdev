import concurrently from "concurrently";
import getPort from "get-port";
import { appendFile, mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

function shellQuote(arg: string): string {
  // Wrap in single quotes, escaping any single quotes within
  return `'${arg.replace(/'/g, "'\\''")}'`;
}

export interface ManagedApp {
  name: string;
  command: string;
  args: string[];
  cwd?: string;
  portEnv?: string;
  portArg?: string;
  readyPattern: RegExp;
  defaultPath?: string;
}

export interface ProcessResult {
  ports: Map<string, number>;
  statuses: Map<string, "starting" | "ready" | "crashed">;
  shutdown: () => Promise<void>;
}

export interface ProcessOptions {
  logDir: string | undefined;
}

export async function startProcesses(
  apps: ManagedApp[],
  options: ProcessOptions,
): Promise<ProcessResult> {
  const ports = new Map<string, number>();
  const statuses = new Map<string, "starting" | "ready" | "crashed">();

  if (options.logDir) await mkdir(options.logDir, { recursive: true });

  // Allocate ports
  for (const app of apps) {
    const port = await getPort();
    ports.set(app.name, port);
    statuses.set(app.name, "starting");
  }

  // Build concurrently commands
  const commands = apps.map((app) => {
    const port = ports.get(app.name)!;
    const args = app.portArg
      ? [...app.args, app.portArg, String(port)]
      : app.args;

    return {
      command: `${app.command} ${args.map(shellQuote).join(" ")}`,
      name: app.name,
      cwd: app.cwd,
      env: {
        ...process.env,
        ...(app.portEnv ? { [app.portEnv]: String(port) } : {}),
        HOST: "0.0.0.0",
      },
    };
  });

  if (commands.length === 0) {
    return { ports, statuses, shutdown: async () => {} };
  }

  const { commands: runningCommands, result } = concurrently(commands, {
    killOthersOn: ["failure"],
    killSignal: "SIGTERM",
    killTimeout: 5000,
  });

  // Set up readiness detection and logging per command
  for (let i = 0; i < runningCommands.length; i++) {
    const cmd = runningCommands[i];
    const app = apps[i];
    const logPath = options.logDir
      ? join(options.logDir, `${app.name}.log`)
      : null;

    if (logPath) {
      await writeFile(logPath, `[${new Date().toISOString()}] Starting ${app.name}\n`);
    }

    cmd.stdout.subscribe({
      next: async (data) => {
        const line = typeof data === "string" ? data : String(data);
        if (logPath) await appendFile(logPath, line).catch(() => {});
        if (
          statuses.get(app.name) === "starting" &&
          app.readyPattern.test(line)
        ) {
          statuses.set(app.name, "ready");
        }
      },
    });

    cmd.stderr.subscribe({
      next: async (data) => {
        const line = typeof data === "string" ? data : String(data);
        if (logPath) await appendFile(logPath, line).catch(() => {});
      },
    });

    cmd.close.subscribe({
      next: (event) => {
        if (event.exitCode !== 0 && statuses.get(app.name) !== "ready") {
          statuses.set(app.name, "crashed");
        }
      },
    });
  }

  // Don't let concurrently's result promise crash the process
  result.catch(() => {});

  const shutdown = async (): Promise<void> => {
    for (const cmd of runningCommands) {
      cmd.kill("SIGTERM");
    }
    // Give processes a moment to exit, but don't hang indefinitely
    await Promise.race([
      result.catch(() => {}),
      new Promise<void>((resolve) => setTimeout(resolve, 3000)),
    ]);
  };

  return { ports, statuses, shutdown };
}
