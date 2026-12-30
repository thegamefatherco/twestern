/**
 * Compiles western-relay to one file that needs nothing else.
 *
 *   bun run build                          for this computer
 *   bun run build linux-arm64 /tmp/relay   for another one, to another place
 *
 * For another system, its OpenTUI library has to be installed: `bun install --os=linux --cpu='*'`.
 */
import { join } from "node:path";
import { parseArgs } from "node:util";

import extension from "../../extension/package.json" with { type: "json" };

/** x64 is for processors without AVX2 too, which cheap servers often have. */
const TARGETS = {
  "linux-arm64": "bun-linux-arm64",
  "linux-x64": "bun-linux-x64-baseline",
  "macos-arm64": "bun-darwin-arm64",
  "macos-x64": "bun-darwin-x64",
  "windows-x64": "bun-windows-x64-baseline",
} as const;

type Target = keyof typeof TARGETS;

const SYSTEMS: Record<string, string> = { darwin: "macos", win32: "windows" };

const isTarget = (name: string): name is Target => name in TARGETS;

const root = join(import.meta.dir, "..");
const { positionals } = parseArgs({ allowPositionals: true });
const thisComputer = `${SYSTEMS[process.platform] ?? process.platform}-${process.arch}`;
const [name = thisComputer, path = "dist/western-relay"] = positionals;
if (!isTarget(name)) {
  throw new Error(
    `Can't build for ${name}. Pick one of ${Object.keys(TARGETS).join(", ")}.`
  );
}

const result = await Bun.build({
  compile: {
    autoloadBunfig: false,
    // Someone else's `.env`, in whatever folder the relay is started from.
    autoloadDotenv: false,
    outfile: path,
    target: TARGETS[name],
  },
  define: {
    "process.env.NODE_ENV": JSON.stringify("production"),
    // Without this, both of Linux's C libraries would have to be installed.
    "process.env.OPENTUI_LIBC": JSON.stringify("glibc"),
    // One version for all of a release.
    "process.env.WESTERN_VERSION": JSON.stringify(extension.version),
  },
  entrypoints: [join(root, "src/index.ts")],
  minify: true,
});
if (!result.success) {
  throw new AggregateError(result.logs, "Could not build western-relay");
}
process.stdout.write(`${name} ${extension.version}: ${path}\n`);
