import { spawnSync } from "node:child_process";
import { loadConfig } from "../../config/reader.js";

export function skillsCommand(subcommand: string | undefined): void {
  if (subcommand !== "install") {
    console.error("Usage: wtdev skills install");
    process.exit(1);
  }
  const config = loadConfig(process.cwd());
  const skills = config.skills.recommend;
  if (skills.length === 0) {
    console.log("No recommended skills configured.");
    return;
  }
  const auto = skills.filter((s) => s.auto);
  const manual = skills.filter((s) => !s.auto);
  if (auto.length > 0) {
    console.log("Installing skills...");
    for (const s of auto) {
      const r = spawnSync("npx", ["skills", "add", s.name, "-g", "-y"], {
        stdio: "inherit",
      });
      console.log(r.status === 0 ? `  ✓ ${s.name}` : `  ✗ ${s.name} (failed)`);
    }
  }
  if (manual.length > 0) {
    console.log("\nRecommended (install manually):");
    for (const s of manual) console.log(`  npx skills add ${s.name} -g -y`);
  }
  console.log(`\nDone. ${auto.length} skill(s) installed.`);
}
