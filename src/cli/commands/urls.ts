import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

export function urlsCommand(): void {
  const envPath = join(process.cwd(), ".wtdev", "gateway.env");
  if (!existsSync(envPath)) {
    console.log("No dev servers running");
    return;
  }
  const content = readFileSync(envPath, "utf-8");
  let gatewayPort = "";
  const apps: string[] = [];
  for (const line of content.split("\n").filter(Boolean)) {
    const [key, value] = line.split("=");
    if (key === "GATEWAY_PORT") gatewayPort = value;
    else if (key.endsWith("_PORT")) {
      const name = key
        .replace(/_PORT$/, "")
        .toLowerCase()
        .replace(/_/g, "-");
      apps.push(`${name}.localhost:${gatewayPort}`);
    }
  }
  console.log(apps.join("  "));
}
