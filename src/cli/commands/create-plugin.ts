import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export function createPluginCommand(args: string[]): void {
  const name = args[0];
  if (!name) {
    console.error("Usage: wtdev create-plugin <name>");
    process.exit(1);
  }
  const dir = name.startsWith("wtdev-plugin-") ? name : `wtdev-plugin-${name}`;
  const pn = name.replace(/^wtdev-plugin-/, "");
  mkdirSync(dir, { recursive: true });
  mkdirSync(join(dir, "tests"), { recursive: true });
  writeFileSync(
    join(dir, "package.json"),
    JSON.stringify(
      {
        name: dir,
        version: "0.1.0",
        description: `wtdev plugin: ${pn}`,
        type: "module",
        main: "dist/index.js",
        types: "dist/index.d.ts",
        keywords: ["wtdev-plugin"],
        scripts: { build: "tsc", test: "vitest run" },
        peerDependencies: { wtdev: "^0.1.0" },
        devDependencies: {
          wtdev: "^0.1.0",
          typescript: "^5.7.0",
          vitest: "^3.0.0",
        },
      },
      null,
      2,
    ) + "\n",
  );
  writeFileSync(
    join(dir, "index.ts"),
    `import { definePlugin } from "wtdev";\n\nexport default definePlugin({\n  name: "${pn}",\n  commands: {\n    "${pn}": {\n      handler: async () => console.log("Hello from ${pn}!"),\n      description: "${pn} command",\n    },\n  },\n});\n`,
  );
  writeFileSync(
    join(dir, "tests/index.test.ts"),
    `import { describe, expect, it } from "vitest";\nimport plugin from "../index.js";\n\ndescribe("${pn}", () => {\n  it("has correct name", () => expect(plugin.name).toBe("${pn}"));\n});\n`,
  );
  writeFileSync(
    join(dir, "tsconfig.json"),
    JSON.stringify(
      {
        compilerOptions: {
          target: "ES2022",
          module: "Node16",
          moduleResolution: "Node16",
          declaration: true,
          outDir: "dist",
          strict: true,
        },
        include: ["*.ts"],
        exclude: ["tests", "dist"],
      },
      null,
      2,
    ) + "\n",
  );
  console.log(`Created plugin scaffold in ${dir}/`);
}
