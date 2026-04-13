export interface LayoutConfig {
  session: string;
  window: string;
  worktreePath: string;
  layout: "full" | "minimal";
  devCommand?: string;
  claudeName: string;
}

export function buildLayoutCommands(config: LayoutConfig): string[] {
  const { session, window, worktreePath, layout, devCommand, claudeName } =
    config;
  const target = `${session}:${window}`;

  if (layout === "minimal") {
    return [
      `tmux send-keys -t "${target}" "claude -n '${claudeName}'" Enter`,
      `tmux split-window -t "${target}" -h -l 40% -c "${worktreePath}"`,
      `tmux select-pane -t "${target}.1"`,
    ];
  }

  const cmds: string[] = [
    `tmux send-keys -t "${target}" "claude -n '${claudeName}'" Enter`,
    `tmux split-window -t "${target}" -h -l 40% -c "${worktreePath}"`,
    `tmux split-window -t "${target}.1" -v -l 50% -c "${worktreePath}"`,
  ];
  if (devCommand)
    cmds.push(`tmux send-keys -t "${target}.2" "${devCommand}" Enter`);
  cmds.push(
    `tmux split-window -t "${target}.0" -v -l 3 -c "${worktreePath}"`,
    `tmux send-keys -t "${target}.3" "wtdev urls" Enter`,
    `tmux select-pane -t "${target}.1"`,
  );
  return cmds;
}
