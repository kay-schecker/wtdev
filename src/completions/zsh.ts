import { getAllCompletions } from "./merge.js";

export function generateZshCompletions(): string {
  const cmds = getAllCompletions()
    .map((c) => `'${c}:${c} command'`)
    .join("\n    ");
  return `#compdef wtdev\n\n_wtdev() {\n  local -a commands\n  commands=(\n    ${cmds}\n  )\n  _arguments -C '1: :->command' '*:: :->args'\n  case $state in\n    command) _describe 'wtdev commands' commands ;;\n    args)\n      case $words[1] in\n        gateway) _values 'subcommand' start stop status logs ;;\n        plugins) _values 'subcommand' add list remove search ;;\n        skills) _values 'subcommand' install ;;\n        *) _files ;;\n      esac ;;\n  esac\n}\n\n_wtdev "$@"\n`;
}
