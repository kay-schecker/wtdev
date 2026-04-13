import { describe, expect, it } from "vitest";
import { mergeCompletions } from "../../src/completions/merge.js";

describe("mergeCompletions", () => {
  it("merges", () => {
    expect(mergeCompletions(["a", "b"], ["c"])).toHaveLength(3);
  });
  it("deduplicates", () => {
    expect(mergeCompletions(["a"], ["a"])).toHaveLength(1);
  });
});
