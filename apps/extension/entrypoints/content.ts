import { GAME_PAGE_PATTERNS } from "@western/proxy/domains";

import { PAGE_SOURCE } from "@/core/page-source";
import { isPanelCommand } from "@/core/panel-command";

const isPageMessage = (data: unknown): boolean =>
  typeof data === "object" &&
  data !== null &&
  "source" in data &&
  data.source === PAGE_SOURCE;

/**
 * Relays messages from entrypoints/page.content.ts, which can't reach the extension APIs, and the
 * panel's commands in the other direction.
 */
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
    browser.runtime.onMessage.addListener((message: unknown, sender) => {
      if (sender.id === browser.runtime.id && isPanelCommand(message)) {
        window.postMessage(message, location.origin);
      }
    });
  },
  matches: GAME_PAGE_PATTERNS,
  runAt: "document_start",
});
