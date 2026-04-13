import { loadConfig } from "../../config/reader.js";
import { startGateway, stopGateway } from "../../gateway/index.js";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

export interface GatewayArgs {
  port?: number;
  apps?: string[];
}

export function parseGatewayArgs(args: string[]): GatewayArgs {
  const result: GatewayArgs = {};
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--port" && args[i + 1]) {
      result.port = parseInt(args[i + 1], 10);
      i++;
    } else if (args[i] === "--apps" && args[i + 1]) {
      result.apps = args[i + 1].split(",");
      i++;
    }
  }
  return result;
}

export async function gatewayCommand(
  subcommand: string | undefined,
  args: string[],
): Promise<void> {
  const projectRoot = process.cwd();

  switch (subcommand) {
    case "start": {
      const config = loadConfig(projectRoot);
      const opts = parseGatewayArgs(args);
      const gateway = await startGateway(projectRoot, config, opts);
      console.log(`\nwtdev gateway running on port ${gateway.port}\n`);
      for (const app of gateway.statuses()) {
        console.log(`  ${app.name}: ${app.url}`);
      }
      console.log(`\n  Dashboard: http://localhost:${gateway.port}\n`);
      process.on("SIGINT", async () => {
        await gateway.shutdown();
        process.exit(0);
      });
      process.on("SIGTERM", async () => {
        await gateway.shutdown();
        process.exit(0);
      });
      break;
    }
    case "stop": {
      console.log(
        stopGateway(projectRoot) ? "Gateway stopped." : "No gateway running.",
      );
      break;
    }
    case "status": {
      const envPath = join(projectRoot, ".wtdev", "gateway.env");
      if (!existsSync(envPath)) {
        console.log("No gateway running.");
        return;
      }
      const content = readFileSync(envPath, "utf-8");
      console.log("Gateway status:\n");
      for (const line of content.split("\n").filter(Boolean)) {
        const [key, value] = line.split("=");
        if (key === "GATEWAY_PORT") console.log(`  Gateway port: ${value}`);
        else {
          const name = key.replace(/_PORT$/, "").toLowerCase();
          console.log(`  ${name}: http://${name}.localhost:${value}`);
        }
      }
      break;
    }
    case "logs": {
      const logsDir = join(projectRoot, ".wtdev", "logs");
      const appName = args[0];
      if (appName) {
        const logPath = join(logsDir, `${appName}.log`);
        if (!existsSync(logPath)) {
          console.error(`No log file for: ${appName}`);
          process.exit(1);
        }
        console.log(readFileSync(logPath, "utf-8"));
      } else {
        if (!existsSync(logsDir)) {
          console.log("No logs found.");
          return;
        }
        for (const f of readdirSync(logsDir).filter((f) =>
          f.endsWith(".log"),
        )) {
          console.log(`--- ${f.replace(".log", "")} ---`);
          console.log(readFileSync(join(logsDir, f), "utf-8"));
        }
      }
      break;
    }
    default:
      console.error("Usage: wtdev gateway <start|stop|status|logs>");
      process.exit(1);
  }
}
