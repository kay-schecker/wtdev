import { buildLayoutCommands } from "./layout.js";

export interface WorktreeInfo {
  repo: string;
  branch: string;
  path: string;
}

export interface SessionConfig {
  sessionName: string;
  worktrees: WorktreeInfo[];
  layout: "full" | "minimal";
  devCommand?: string;
}

export function buildSessionScript(config: SessionConfig): string {
  const { sessionName, worktrees, layout, devCommand } = config;
  const lines: string[] = [
    "#!/bin/bash",
    "",
    `SESSION="${sessionName}"`,
    "",
    `if tmux has-session -t "$SESSION" 2>/dev/null; then`,
    `  tmux attach -t "$SESSION"`,
    "  exit 0",
    "fi",
    "",
    `tmux new-session -d -s "$SESSION" -n _setup`,
    "",
  ];
  for (const wt of worktrees) {
    const windowName = `${wt.repo}:${wt.branch}`;
    lines.push(
      `tmux new-window -t "$SESSION" -n "${windowName}" -c "${wt.path}"`,
    );
    lines.push(
      ...buildLayoutCommands({
        session: "$SESSION",
        window: windowName,
        worktreePath: wt.path,
        layout,
        devCommand,
        claudeName: windowName,
      }),
      "",
    );
  }
  lines.push(
    'tmux kill-window -t "$SESSION:_setup" 2>/dev/null',
    'tmux select-window -t "$SESSION:1" 2>/dev/null',
    'tmux attach -t "$SESSION"',
  );
  return lines.join("\n");
}
