import { defineConfig } from "tsup";

export default defineConfig({
	entry: {
		index: "src/index.ts",
		"bin/wtdev": "bin/wtdev.ts",
	},
	format: ["esm"],
	dts: true,
	clean: true,
	target: "node20",
	splitting: false,
	sourcemap: true,
	shims: true,
});
