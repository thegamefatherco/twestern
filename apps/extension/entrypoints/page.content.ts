import { GAME_PAGE_PATTERNS } from "@western/proxy/domains";

import { PAGE_SOURCE } from "@/core/page-source";
import { PAGE_COLLECTORS } from "@/features/page";
import type { PostPageMessage } from "@/features/types";

const post: PostPageMessage = (message) => {
  window.postMessage({ ...message, source: PAGE_SOURCE }, location.origin);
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
