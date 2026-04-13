import { execSync, spawnSync } from "node:child_process";
import { buildSessionScript } from "../../tmux/session.js";
import { loadConfig } from "../../config/reader.js";
import { detectDevCommand } from "../../config/detect.js";
import type { WorktreeInfo } from "../../tmux/session.js";

export function sessionCommand(args: string[]): void {
  const projectRoot = process.cwd();
  const config = loadConfig(projectRoot);
  if (!config.tmux) {
    console.error(
      "tmux is not configured. Add a [tmux] section to .config/wtdev.toml",
    );
    process.exit(1);
  }
  try {
    execSync("tmux -V", { stdio: "pipe" });
  } catch {
    console.error("tmux is not installed. Install: brew install tmux");
    process.exit(1);
  }
  const worktrees = parseGitWorktrees();
  const devCommand =
    config.tmux["dev-command"] ?? detectDevCommand(projectRoot);
  const script = buildSessionScript({
    sessionName: "dev",
    worktrees,
    layout: config.tmux.layout ?? "full",
    devCommand,
  });
  spawnSync("bash", ["-c", script], { stdio: "inherit" });
}

function parseGitWorktrees(): WorktreeInfo[] {
  try {
    const output = execSync("git worktree list --porcelain", {
      encoding: "utf-8",
    });
    const worktrees: WorktreeInfo[] = [];
    for (const block of output.split("\n\n").filter(Boolean)) {
      const lines = block.split("\n");
      const wLine = lines.find((l) => l.startsWith("worktree "));
      const bLine = lines.find((l) => l.startsWith("branch "));
      if (wLine && bLine) {
        const path = wLine.replace("worktree ", "");
        const branch = bLine.replace("branch refs/heads/", "");
        const parts = path.split("/");
        const repo = parts[parts.length - 2] ?? "repo";
        worktrees.push({ repo, branch, path });
      }
    }
    return worktrees;
  } catch {
    return [];
  }
}
