import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { chromium } from "playwright";
import type { BrowserContext, Page } from "playwright";
import { build } from "wxt";

import type { SavedBattle } from "../features/fort-battle/saved-battle.ts";
import { summaryOf } from "../features/fort-battle/saved-battle.ts";
import { NOW, SERVER, TIME_ZONE } from "./sample/world.ts";

/** In the extension's pages. Chromium only has it by this name. */
declare const chrome: typeof browser;

/** Runs the built extension in Chromium with made-up data, without the game. */

const ROOT = path.resolve(import.meta.dirname, "..");
/** Teams are only in builds with a relay. This name can't exist, so nothing is ever reached. */
const RELAY_URL = "wss://relay.invalid/relay";
const MANIFEST = "manifest.json";
/** Everything is on the disk, so what takes longer never comes. */
const TIMEOUT_MS = 5000;
/** Pictures for screens with twice the pixels. */
const PIXEL_RATIO = 2;

export type Shell = "panel" | "tab";

/** What the extension has stored, by the names in the features' `storage.ts`, without the area. */
export interface Stored {
  battles: readonly SavedBattle[];
  local: Readonly<Record<string, unknown>>;
  session: Readonly<Record<string, unknown>>;
}

export interface Extension {
  /** A page of the extension with a tool, once everything is stored. */
  open: (options: {
    shell: Shell;
    stored: Stored;
    tool: string;
    viewport: { height: number; width: number };
  }) => Promise<Page>;
  /** The browser's own page with all extensions. */
  openExtensionsPage: () => Promise<Page>;
}

interface RunningExtension extends Extension {
  close: () => Promise<void>;
}

/** Builds apart from `.output`, so that a build someone has loaded in their browser stays. */
const buildInto = async (folder: string): Promise<string> => {
  process.env.VITE_RELAY_URL = RELAY_URL;
  await build({ outDir: folder, root: ROOT });
  const built = path.join(folder, "chrome-mv3");
  // The background would connect to the relay, send notifications and replace the made-up data.
  const file = path.join(built, MANIFEST);
  const { background: _, ...manifest } = JSON.parse(
    await readFile(file, "utf-8")
  ) as Record<string, unknown>;
  await writeFile(file, JSON.stringify(manifest));
  return built;
};

/** Fills the storage as the background and the panel would. */
const store = async (page: Page, stored: Stored): Promise<void> => {
  await page.evaluate(
    async ({ battles, local, session }) => {
      await chrome.storage.local.clear();
      await chrome.storage.session.clear();
      await chrome.storage.local.set(local);
      await chrome.storage.session.set(session);
      // The same database as in `features/fort-battle/battle-store.ts`.
      const { promise, reject, resolve } = Promise.withResolvers<IDBDatabase>();
      const request = indexedDB.open("fort-battles", 1);
      request.addEventListener("upgradeneeded", () => {
        request.result.createObjectStore("battles", { keyPath: "id" });
        request.result.createObjectStore("summaries", { keyPath: "id" });
      });
      request.addEventListener("success", () => {
        resolve(request.result);
      });
      request.addEventListener("error", () => {
        reject(new Error("Could not open the database"));
      });
      const database = await promise;
      const saving = Promise.withResolvers<null>();
      const transaction = database.transaction(
        ["battles", "summaries"],
        "readwrite"
      );
      transaction.addEventListener("complete", () => {
        saving.resolve(null);
      });
      transaction.addEventListener("abort", () => {
        saving.reject(new Error("Could not save the battles"));
      });
      for (const name of ["battles", "summaries"]) {
        transaction.objectStore(name).clear();
      }
      for (const { battle, summary } of battles) {
        transaction.objectStore("battles").put(battle);
        transaction.objectStore("summaries").put(summary);
      }
      await saving.promise;
      database.close();
    },
    {
      battles: stored.battles.map((battle) => ({
        battle,
        summary: summaryOf(battle),
      })),
      local: stored.local,
      session: stored.session,
    }
  );
};

const extensionIdOf = async (context: BrowserContext): Promise<string> => {
  const page = await context.newPage();
  await page.goto("chrome://extensions");
  const id = await page.locator("extensions-item").getAttribute("id");
  await page.close();
  if (id === null) {
    throw new Error("Chromium did not load the extension");
  }
  return id;
};

/** Starts a browser with the extension. Each has its own storage. */
const launch = async (
  extension: string,
  profile: string
): Promise<RunningExtension> => {
  const context = await chromium.launchPersistentContext(profile, {
    args: [
      `--disable-extensions-except=${extension}`,
      `--load-extension=${extension}`,
    ],
    // Only the full browser can load extensions, not the smaller headless one.
    channel: "chromium",
    colorScheme: "dark",
    deviceScaleFactor: PIXEL_RATIO,
    locale: "en-US",
    reducedMotion: "reduce",
    timezoneId: TIME_ZONE,
  });
  context.setDefaultTimeout(TIMEOUT_MS);
  // Nothing in the pictures may come from the internet.
  await context.route(/^https?:/u, async (route) => {
    await route.abort();
  });
  const origin = `chrome-extension://${await extensionIdOf(context)}`;

  return {
    close: async () => {
      await context.close();
    },
    open: async ({ shell, stored, tool, viewport }) => {
      const page = await context.newPage();
      await page.setViewportSize(viewport);
      await page.goto(`${origin}/${MANIFEST}`);
      await store(page, stored);
      await page.clock.setFixedTime(NOW);
      await page.addInitScript(
        ({ server, toolId }) => {
          localStorage.setItem("western.extension.tool", toolId);
          // The panel asks for the tab in front, which would be a world.
          const { tabs } = chrome;
          Object.defineProperty(tabs, "query", {
            value: async () => [{ url: `https://${server}/game.php` }],
          });
        },
        { server: SERVER, toolId: tool }
      );
      await page.goto(
        shell === "panel"
          ? `${origin}/sidepanel.html`
          : `${origin}/tools.html?server=${SERVER}#${tool}`
      );
      await page.locator("main").waitFor();
      return page;
    },
    openExtensionsPage: async () => {
      const page = await context.newPage();
      await page.goto("chrome://extensions");
      return page;
    },
  };
};

/** Builds the extension and starts a number of browsers with it, for as long as `work` takes. */
export const withExtensions = async (
  count: number,
  work: (extensions: Extension[]) => Promise<void>
): Promise<void> => {
  const folder = await mkdtemp(path.join(tmpdir(), "western-screenshots-"));
  const started: RunningExtension[] = [];
  try {
    const extension = await buildInto(folder);
    for (let index = 0; index < count; index += 1) {
      started.push(
        await launch(extension, path.join(folder, `profile-${index}`))
      );
    }
    await work(started);
  } finally {
    await Promise.all(started.map(({ close }) => close()));
    await rm(folder, { force: true, recursive: true });
  }
};
