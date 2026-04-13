import { getAllCompletions } from "./merge.js";

export function generateZshCompletions(): string {
	const cmds = getAllCompletions()
		.map((c) => `    '${c}:${c} command'`)
		.join("\n");

	return `#compdef wtdev

_wtdev() {
  local -a commands
  commands=(
${cmds}
  )

  _arguments -C \\
    '1: :->command' \\
    '*:: :->args'

  case $state in
    command)
      _describe 'wtdev commands' commands
      ;;
    args)
      case $words[1] in
        gateway) _values 'subcommand' start stop kill status logs ;;
        plugins) _values 'subcommand' add list remove search ;;
        skills) _values 'subcommand' install ;;
        hook) _values 'event' pre-start post-start post-switch pre-commit pre-merge post-merge pre-remove ;;
        *) _files ;;
      esac
      ;;
  esac
}

compdef _wtdev wtdev
`;
}
