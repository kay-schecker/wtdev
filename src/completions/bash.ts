import { getAllCompletions } from "./merge.js";

export function generateBashCompletions(): string {
  const cmds = getAllCompletions().join(" ");
  return `_wtdev() {\n  local cur prev\n  COMPREPLY=()\n  cur="\${COMP_WORDS[COMP_CWORD]}"\n  prev="\${COMP_WORDS[COMP_CWORD-1]}"\n  case "\${prev}" in\n    gateway) COMPREPLY=( $(compgen -W "start stop status logs" -- "\${cur}") ); return ;;\n    plugins) COMPREPLY=( $(compgen -W "add list remove search" -- "\${cur}") ); return ;;\n    skills) COMPREPLY=( $(compgen -W "install" -- "\${cur}") ); return ;;\n  esac\n  if [[ \${COMP_CWORD} -eq 1 ]]; then\n    COMPREPLY=( $(compgen -W "${cmds}" -- "\${cur}") )\n  fi\n}\ncomplete -F _wtdev wtdev\n`;
}
