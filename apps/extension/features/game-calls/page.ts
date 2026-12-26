import { withoutScriptVars } from "@western/proxy/chat-vars";
import {
  fortMapIdOf,
  isGameCallUrl,
  toGameCall,
} from "@western/proxy/game-call";
import {
  initializeProxy,
  onCapture,
  setBodyRewriter,
} from "@western/proxy/proxy";

import type { PageCollector } from "../types.ts";

/** Copies the game's requests to the background. Must start before any of the game's scripts. */
export const captureGameCalls: PageCollector = (post) => {
  // The fort battles read the maps themselves, in fort-battle/page.ts.
  initializeProxy((url) => isGameCallUrl(url) || fortMapIdOf(url) !== null);
  setBodyRewriter(withoutScriptVars);
  onCapture((captured) => {
    if (isGameCallUrl(captured.url)) {
      post({
        call: toGameCall(captured),
        type: "game-call",
      });
    }
  });
};
