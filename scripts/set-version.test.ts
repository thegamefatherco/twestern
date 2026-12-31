import { describe, expect, test } from "bun:test";
import { join } from "node:path";

import {
  isNewer,
  manifestVersion,
  setLockedVersion,
  setManifestVersion,
  versionOf,
} from "./set-version";

const read = (path: string): Promise<string> =>
  Bun.file(join(import.meta.dir, "..", path)).text();

describe("versionOf", () => {
  test("takes the version from a tag", () => {
    expect(versionOf("v0.2.0")).toBe("0.2.0");
    expect(versionOf("v10.0.12")).toBe("10.0.12");
  });

  test("rejects what browsers don't accept", () => {
    for (const tag of ["", "0.2.0", "v0.2", "v0.2.0-beta", "v01.2.3", "main"]) {
      expect(() => versionOf(tag)).toThrow("not a version tag");
    }
  });
});

describe("setManifestVersion", () => {
  test("changes only the version at the top level", () => {
    const text = `{
  "name": "a",
  "version": "0.1.0",
  "nested": {
    "version": "0.1.0"
  }
}
`;
    expect(setManifestVersion(text, "0.2.0")).toBe(
      text.replace("0.1.0", "0.2.0")
    );
  });

  test("fails without a version", () => {
    expect(() => setManifestVersion('{\n  "name": "a"\n}', "0.2.0")).toThrow();
  });
});

describe("setLockedVersion", () => {
  const lock = `{
  "workspaces": {
    "apps/docs": {
      "name": "docs",
      "version": "0.1.0",
    },
    "apps/extension": {
      "name": "extension",
      "version": "0.1.0",
    },
  },
}
`;

  test("changes only the extension", () => {
    const changed = setLockedVersion(lock, "0.2.0");
    expect(changed).toContain('"name": "extension",\n      "version": "0.2.0"');
    expect(changed).toContain('"name": "docs",\n      "version": "0.1.0"');
  });

  test("works with the line ends of Windows", () => {
    const windows = lock.replaceAll("\n", "\r\n");
    expect(setLockedVersion(windows, "0.2.0")).toBe(
      setLockedVersion(lock, "0.2.0").replaceAll("\n", "\r\n")
    );
  });
});

test("isNewer compares numbers, not text", () => {
  expect(isNewer("0.10.0", "0.9.0")).toBe(true);
  expect(isNewer("0.2.0", "0.2.0")).toBe(false);
  expect(isNewer("0.1.9", "0.2.0")).toBe(false);
});

test("the files of this repository can be changed, and agree", async () => {
  const extension = await read("apps/extension/package.json");
  const root = await read("package.json");
  const lock = await read("bun.lock");
  const version = manifestVersion(extension);

  expect(manifestVersion(root)).toBe(version);
  expect(setLockedVersion(lock, version)).toBe(lock);
  expect(setLockedVersion(lock, "99.0.0")).not.toBe(lock);
});
