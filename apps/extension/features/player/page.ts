import { readPlayer } from "@western/player/read-player";
import type { TheWestWindow } from "@western/types/parent/window.d";

import { PAGE_SOURCE } from "../../core/page-source.ts";
import type { PageCollector, PostPageMessage } from "../types.ts";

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

const watchPlayer = (post: PostPageMessage): void => {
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

/** Sends the player card whenever it changes, once the game's objects exist. */
export const collectPlayer: PageCollector = (post) => {
  document.addEventListener(
    "DOMContentLoaded",
    () => {
      watchPlayer(post);
    },
    { once: true }
  );
};
