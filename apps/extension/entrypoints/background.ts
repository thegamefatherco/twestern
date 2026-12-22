import { gameServerOf } from "@western/proxy/domains";

import { syncFaroBlocking } from "@/lib/faro-blocking";
import { handleGameCall } from "@/lib/game-call-handlers";
import { pageMessageSchema } from "@/lib/messages";
import { savePlayer } from "@/lib/save-player";
import { syncSidePanel } from "@/lib/side-panel";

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
    if (message.data.type === "player") {
      void savePlayer(server, message.data.player);
      return;
    }
    void handleGameCall(message.data.call, server);
  });
};

export default defineBackground(() => {
  listenToGamePages();
  syncFaroBlocking();
  syncSidePanel();
});
