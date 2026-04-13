import { getAllCompletions } from "./merge.js";

export function generateFishCompletions(): string {
  const lines = getAllCompletions().map(
    (c) =>
      `complete -c wtdev -n '__fish_use_subcommand' -a '${c}' -d '${c}'`,
  );
  lines.push(
    "complete -c wtdev -n '__fish_seen_subcommand_from gateway' -a 'start stop status logs'",
    "complete -c wtdev -n '__fish_seen_subcommand_from plugins' -a 'add list remove search'",
    "complete -c wtdev -n '__fish_seen_subcommand_from skills' -a 'install'",
  );
  return lines.join("\n") + "\n";
}
