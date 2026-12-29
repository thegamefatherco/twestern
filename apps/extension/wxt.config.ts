import tailwindcss from "@tailwindcss/vite";
import { varlockVitePlugin } from "@varlock/vite-integration";
import { GAME_HOST_PATTERNS } from "@western/proxy/domains";
import { defineConfig } from "wxt";

import {
  FARO_RULES,
  FARO_RULES_FILE,
  FARO_RULESET_ID,
} from "./features/faro/rules.ts";

// See https://wxt.dev/api/reference/wxt/interfaces/inlineconfig.html
export default defineConfig({
  hooks: {
    // Written from code, so the market list stays in one place.
    "build:publicAssets": (_wxt, files) => {
      files.push({
        contents: JSON.stringify(FARO_RULES),
        relativeDest: FARO_RULES_FILE,
      });
    },
  },
  manifest: ({ browser }) => ({
    // A toolbar button without a popup: clicking it opens the side panel on game tabs.
    action: {},
    ...(browser === "firefox" && {
      browser_specific_settings: {
        gecko: {
          // Only in a fort team: see features/fort-team/consent.ts.
          data_collection_permissions: {
            optional: ["websiteContent"],
            required: ["none"],
          },
          id: "western@western.invalid",
          // The first version with content scripts in the page's own world.
          strict_min_version: "128.0",
        },
      },
    }),
    declarative_net_request: {
      rule_resources: [
        { enabled: true, id: FARO_RULESET_ID, path: FARO_RULES_FILE },
      ],
    },
    description: "Tools for The West in a side panel next to the game.",
    // Lets the background read the URL of game tabs, without the broad "tabs" permission.
    host_permissions: GAME_HOST_PATTERNS,
    // The first version in which a connection keeps the background running.
    ...(browser !== "firefox" && { minimum_chrome_version: "116" }),
    name: "Western",
    permissions: [
      "alarms",
      "declarativeNetRequest",
      "notifications",
      // Plays the alerts' sounds; Firefox's background can do that itself.
      ...(browser === "firefox" ? [] : ["offscreen"]),
      "storage",
      // Keeps the browser from deleting saved fort battles when the disk fills up.
      "unlimitedStorage",
    ],
  }),
  // Content scripts in the page's own world need Manifest V3, in Firefox too.
  manifestVersion: 3,
  modules: ["@wxt-dev/module-react"],
  vite: () => ({
    plugins: [varlockVitePlugin(), tailwindcss()],
  }),
  webExt: {
    chromiumArgs: ["--user-data-dir=./.wxt/chrome-data"],
    keepProfileChanges: true,
    startUrls: ["https://www.the-west.net"],
  },
  // Names the files of a release: western-0.1.0-chrome.zip.
  zip: { name: "western" },
});
