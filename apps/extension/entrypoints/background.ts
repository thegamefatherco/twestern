import { gameServerOf } from "@western/proxy/domains";

import { syncSidePanel } from "@/core/side-panel";
import { routePageMessage, setupFeatures } from "@/features/background";
import { pageMessageSchema } from "@/features/messages";

/** What the content script relays from the game page. */
const listenToGamePages = (): void => {
  browser.runtime.onMessage.addListener((payload: unknown, sender) => {
    const server = gameServerOf(sender.url);
    if (sender.id !== browser.runtime.id || server === null) {
      return;
    }
    const message = pageMessageSchema.safeParse(payload);
    if (!message.success) {
      if (import.meta.env.DEV) {
        console.warn("[western] Rejected a page message", message.error);
      }
      return;
    }
    void routePageMessage(message.data, server);
  });
};

export default defineBackground(() => {
  listenToGamePages();
  setupFeatures();
  syncSidePanel();
});
