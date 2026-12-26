import { readPlayer } from "@western/player/read-player";

import { createDelayedSend, onGameLoaded } from "../../core/game-page.ts";
import type { PageCollector } from "../types.ts";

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

/** Sends the player card whenever it changes, once the game's objects exist. */
export const collectPlayer: PageCollector = (post) => {
  onGameLoaded(({ Character, EventHandler, Game }) => {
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
        post({ player, type: "player" });
      }
    };
    EventHandler.listen(
      PLAYER_SIGNALS,
      createDelayedSend(send, PLAYER_DELAY_MS)
    );
    send();
  });
};
