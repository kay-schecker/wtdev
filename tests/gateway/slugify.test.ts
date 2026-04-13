import { describe, expect, it } from "vitest";
import { slugify } from "../../src/gateway/slugify.js";

describe("slugify", () => {
	it("lowercases", () => {
		expect(slugify("Portal")).toBe("portal");
	});

	it("replaces spaces with hyphens", () => {
		expect(slugify("My App")).toBe("my-app");
	});

	it("replaces multiple spaces", () => {
		expect(slugify("Storybook  UI")).toBe("storybook-ui");
	});

	it("strips special characters", () => {
		expect(slugify("App (Beta)")).toBe("app-beta");
	});

	it("trims leading/trailing hyphens", () => {
		expect(slugify("--hello--")).toBe("hello");
	});

	it("handles already-valid slugs", () => {
		expect(slugify("my-app")).toBe("my-app");
	});

	it("handles mixed case with numbers", () => {
		expect(slugify("App V2 Beta")).toBe("app-v2-beta");
	});

	it("collapses multiple separators", () => {
		expect(slugify("a---b___c")).toBe("a-b-c");
	});
});
