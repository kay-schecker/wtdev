import { spawnSync } from "node:child_process";

export function upgradeCommand(): void {
  console.log("Upgrading wtdev...");
  const r = spawnSync("npm", ["install", "-g", "wtdev@latest"], {
    stdio: "inherit",
  });
  if (r.status === 0) console.log("wtdev upgraded.");
  else {
    console.error("Failed. Try: npm install -g wtdev@latest");
    process.exit(1);
  }
}
