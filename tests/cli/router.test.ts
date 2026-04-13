import { describe, expect, it } from "vitest";
import { resolveCommand, BUILTIN_COMMANDS } from "../../src/cli/router.js";

describe("resolveCommand", () => {
  it("recognizes builtin commands", () => {
    expect(resolveCommand(["gateway", "start"])).toEqual({
      type: "builtin",
      command: "gateway",
      subcommand: "start",
      args: [],
    });
  });

  it("passes unknown commands to wt", () => {
    expect(resolveCommand(["switch", "--create", "foo"])).toEqual({
      type: "passthrough",
      args: ["switch", "--create", "foo"],
    });
  });

  it("recognizes top-level builtins", () => {
    expect(resolveCommand(["init"])).toEqual({
      type: "builtin",
      command: "init",
      subcommand: undefined,
      args: [],
    });
  });

  it("passes args after builtin command", () => {
    expect(resolveCommand(["gateway", "start", "--port", "8080"])).toEqual({
      type: "builtin",
      command: "gateway",
      subcommand: "start",
      args: ["--port", "8080"],
    });
  });

  it("shows help with no args", () => {
    expect(resolveCommand([])).toEqual({ type: "help" });
  });

  it("shows help with --help flag", () => {
    expect(resolveCommand(["--help"])).toEqual({ type: "help" });
  });

  it("shows version with --version flag", () => {
    expect(resolveCommand(["--version"])).toEqual({ type: "version" });
  });

  it("lists all builtin commands", () => {
    expect(BUILTIN_COMMANDS).toContain("gateway");
    expect(BUILTIN_COMMANDS).toContain("session");
    expect(BUILTIN_COMMANDS).toContain("init");
    expect(BUILTIN_COMMANDS).toContain("doctor");
    expect(BUILTIN_COMMANDS).toContain("urls");
    expect(BUILTIN_COMMANDS).toContain("skills");
    expect(BUILTIN_COMMANDS).toContain("plugins");
    expect(BUILTIN_COMMANDS).toContain("create-plugin");
    expect(BUILTIN_COMMANDS).toContain("completions");
    expect(BUILTIN_COMMANDS).toContain("upgrade");
  });
});
