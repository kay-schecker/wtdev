import { describe, expect, it } from "vitest";
import { parseGatewayArgs } from "../../../src/cli/commands/gateway.js";

describe("parseGatewayArgs", () => {
  it("parses --port flag", () => {
    expect(parseGatewayArgs(["--port", "8080"]).port).toBe(8080);
  });
  it("parses --apps flag", () => {
    expect(parseGatewayArgs(["--apps", "portal,diff"]).apps).toEqual([
      "portal",
      "diff",
    ]);
  });
  it("returns undefined for missing flags", () => {
    const opts = parseGatewayArgs([]);
    expect(opts.port).toBeUndefined();
    expect(opts.apps).toBeUndefined();
  });
});
