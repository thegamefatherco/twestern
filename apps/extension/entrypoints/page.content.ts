import { readPlayer } from "@western/player/read-player";
import { withoutScriptVars } from "@western/proxy/chat-vars";
import { GAME_PAGE_PATTERNS } from "@western/proxy/domains";
import { isGameCallUrl, toGameCall } from "@western/proxy/game-call";
import {
  initializeProxy,
  onCapture,
  setBodyRewriter,
} from "@western/proxy/proxy";
import type { TheWestWindow } from "@western/types/parent/window.d";

import type { PageMessage } from "@/lib/messages";
import { PAGE_SOURCE } from "@/lib/page-source";

/** Signals the game fires when something on the player card changes. */
const PLAYER_SIGNALS = [
  "char_deposit_changed",
  "char_home_town_changed",
  "char_money_changed",
  "char_nuggets_changed",
  "character_exp_changed",
  "character_level_up",
  "character_values_changed",
  "energy",
  "health",
  "position_change",
  "upb_changed",
  "veteran_points_changed",
];
/** One server answer changes several values at once; they are sent together. */
const PLAYER_DELAY_MS = 100;

const post = (message: PageMessage): void => {
  window.postMessage(message, location.origin);
};

const watchPlayer = (): void => {
  const { Character, EventHandler, Game } =
    window as unknown as Partial<TheWestWindow>;
  // Logged-out visits get a page without the game.
  if (
    Character === undefined ||
    EventHandler === undefined ||
    Game === undefined
  ) {
    return;
  }
  const send = (): void => {
    const player = readPlayer(Character, Game.worldName);
    if (player !== null) {
      post({ player, source: PAGE_SOURCE, type: "player" });
    }
  };
  let timer: number | undefined;
  EventHandler.listen(PLAYER_SIGNALS, () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(send, PLAYER_DELAY_MS);
  });
  send();
};

/** Runs in the game's own JavaScript world, before any of the game's scripts. */
export default defineContentScript({
  main: () => {
    initializeProxy(isGameCallUrl);
    setBodyRewriter(withoutScriptVars);
    onCapture((captured) => {
      post({
        call: toGameCall(captured),
        source: PAGE_SOURCE,
        type: "game-call",
      });
    });
    document.addEventListener("DOMContentLoaded", watchPlayer, { once: true });
  },
  matches: GAME_PAGE_PATTERNS,
  runAt: "document_start",
  world: "MAIN",
});
