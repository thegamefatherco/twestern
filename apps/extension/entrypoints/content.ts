import { GAME_PAGE_PATTERNS } from "@western/proxy/domains";

import { PAGE_SOURCE } from "@/core/page-source";

const isPageMessage = (data: unknown): boolean =>
  typeof data === "object" &&
  data !== null &&
  "source" in data &&
  data.source === PAGE_SOURCE;

/** Relays messages from entrypoints/page.content.ts, which can't reach the extension APIs. */
export default defineContentScript({
  main: (ctx) => {
    ctx.addEventListener(window, "message", (event) => {
      if (event.source !== window || !isPageMessage(event.data)) {
        return;
      }
      const forward = async (): Promise<void> => {
        try {
          await browser.runtime.sendMessage(event.data);
        } catch (error) {
          console.error("[western] Could not forward a page message", error);
        }
      };
      void forward();
    });
  },
  matches: GAME_PAGE_PATTERNS,
  runAt: "document_start",
});
