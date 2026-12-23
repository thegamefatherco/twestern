import { withoutScriptVars } from "@western/proxy/chat-vars";
import { isGameCallUrl, toGameCall } from "@western/proxy/game-call";
import {
  initializeProxy,
  onCapture,
  setBodyRewriter,
} from "@western/proxy/proxy";

import { PAGE_SOURCE } from "../../core/page-source.ts";
import type { PageCollector } from "../types.ts";

/** Copies the game's requests to the background. Must start before any of the game's scripts. */
export const captureGameCalls: PageCollector = (post) => {
  initializeProxy(isGameCallUrl);
  setBodyRewriter(withoutScriptVars);
  onCapture((captured) => {
    post({
      call: toGameCall(captured),
      source: PAGE_SOURCE,
      type: "game-call",
    });
  });
};
