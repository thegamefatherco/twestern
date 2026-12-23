import { GAME_PAGE_PATTERNS } from "@western/proxy/domains";

import type { PageMessage } from "@/features/messages";
import { PAGE_COLLECTORS } from "@/features/page";

const post = (message: PageMessage): void => {
  window.postMessage(message, location.origin);
};

/** Runs in the game's own JavaScript world, before any of the game's scripts. */
export default defineContentScript({
  main: () => {
    for (const collect of PAGE_COLLECTORS) {
      try {
        collect(post);
      } catch (error) {
        console.error("[western] A page collector failed", error);
      }
    }
  },
  matches: GAME_PAGE_PATTERNS,
  runAt: "document_start",
  world: "MAIN",
});
