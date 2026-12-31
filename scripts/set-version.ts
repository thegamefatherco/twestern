/**
 * Sets the version of a release, from its tag. Only the release's workflows run it.
 *
 *   bun scripts/set-version.ts v0.2.0
 *   bun scripts/set-version.ts v0.2.0 --if-newer   leaves a version that is the same or later
 *
 * Without dependencies: it runs before they are installed.
 */
import { join } from "node:path";
import { parseArgs } from "node:util";

/** Without leading zeros and suffixes: browsers don't accept them. */
const TAG = /^v((?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*))$/;

/** At the top level only, so that no dependency's version counts. */
const MANIFEST_VERSION = /^( {2}"version": ")([^"]*)(")/m;

/** The extension's entry in `bun.lock`, which the next `bun install` would change otherwise. */
const LOCKED_VERSION =
  /(^ {4}"apps\/extension": \{\r?\n {6}"name": "extension",\r?\n {6}"version": ")([^"]*)(")/m;

/** `v0.2.0` → `0.2.0`. */
export const versionOf = (tag: string): string => {
  const version = TAG.exec(tag)?.[1];
  if (version === undefined) {
    throw new Error(`${tag} is not a version tag, such as v0.2.0.`);
  }
  return version;
};

const replaceVersion = (
  text: string,
  pattern: RegExp,
  version: string
): string => {
  if (!pattern.test(text)) {
    throw new Error("There is no version to replace.");
  }
  return text.replace(
    pattern,
    (_match, before: string, _old: string, after: string) =>
      `${before}${version}${after}`
  );
};

/** The version in a `package.json`. */
export const manifestVersion = (text: string): string => {
  const version = MANIFEST_VERSION.exec(text)?.[2];
  if (version === undefined) {
    throw new Error("There is no version in package.json.");
  }
  return version;
};

/** A `package.json` with another version, and nothing else changed. */
export const setManifestVersion = (text: string, version: string): string =>
  replaceVersion(text, MANIFEST_VERSION, version);

/** `bun.lock` with another version of the extension. */
export const setLockedVersion = (text: string, version: string): string =>
  replaceVersion(text, LOCKED_VERSION, version);

/** Whether `version` comes after `current`. */
export const isNewer = (version: string, current: string): boolean =>
  Bun.semver.order(version, current) > 0;

const EXTENSION_MANIFEST = "apps/extension/package.json";

const FILES = [
  { path: EXTENSION_MANIFEST, set: setManifestVersion },
  { path: "package.json", set: setManifestVersion },
  { path: "bun.lock", set: setLockedVersion },
];

const main = async (): Promise<void> => {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: { "if-newer": { default: false, type: "boolean" } },
  });
  const root = join(import.meta.dir, "..");
  const version = versionOf(positionals[0] ?? "");
  const current = manifestVersion(
    await Bun.file(join(root, EXTENSION_MANIFEST)).text()
  );
  if (values["if-newer"] && !isNewer(version, current)) {
    process.stdout.write(`Already at ${current}, so not set to ${version}.\n`);
    return;
  }

  // All of them before the first is written, so that a failure changes nothing.
  const changed = await Promise.all(
    FILES.map(async ({ path, set }) => ({
      path,
      text: set(await Bun.file(join(root, path)).text(), version),
    }))
  );
  for (const { path, text } of changed) {
    await Bun.write(join(root, path), text);
  }
  process.stdout.write(`${current} → ${version}\n`);
};

if (import.meta.main) {
  await main();
}
