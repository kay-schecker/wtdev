import { generateZshCompletions } from "../../completions/zsh.js";
import { generateBashCompletions } from "../../completions/bash.js";
import { generateFishCompletions } from "../../completions/fish.js";
import {
  appendFileSync,
  existsSync,
  readFileSync,
  mkdirSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

export function completionsCommand(args: string[]): void {
  const sub = args[0];
  if (sub === "install") {
    installCompletions();
    return;
  }
  switch (sub) {
    case "zsh":
      console.log(generateZshCompletions());
      break;
    case "bash":
      console.log(generateBashCompletions());
      break;
    case "fish":
      console.log(generateFishCompletions());
      break;
    default:
      console.error("Usage: wtdev completions <install|zsh|bash|fish>");
      process.exit(1);
  }
}

function installCompletions(): void {
  const shell = process.env.SHELL ?? "";
  const home = process.env.HOME ?? "";
  if (shell.endsWith("zsh")) {
    const rc = join(home, ".zshrc");
    const snippet = '\neval "$(wtdev completions zsh)"\n';
    if (
      existsSync(rc) &&
      readFileSync(rc, "utf-8").includes("wtdev completions")
    ) {
      console.log("Already installed in ~/.zshrc");
      return;
    }
    appendFileSync(rc, snippet);
    console.log("Added to ~/.zshrc — restart shell or: source ~/.zshrc");
  } else if (shell.endsWith("bash")) {
    const rc = join(home, ".bashrc");
    appendFileSync(rc, '\neval "$(wtdev completions bash)"\n');
    console.log("Added to ~/.bashrc");
  } else if (shell.endsWith("fish")) {
    const dir = join(home, ".config/fish/completions");
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "wtdev.fish"), generateFishCompletions());
    console.log("Installed fish completions");
  } else {
    console.error(
      `Unknown shell: ${shell}\nManual: eval "$(wtdev completions zsh)"`,
    );
  }
}
