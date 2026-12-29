import { createDelayedSend, onGameLoaded } from "../../core/game-page.ts";
import { htmlToText } from "../../core/html-text.ts";
import type { PageCollector } from "../types.ts";
import { readRooms } from "./read-rooms.ts";

/** The game joins all of the player's rooms at once when its chat connects. */
const ROOMS_DELAY_MS = 500;
const ROOM_SIGNALS = ["chat_room_added", "fort_battle_joined"];

/** Sends the fort battles the player joined: each has a chat room, which knows its start. */
export const collectUpcomingBattles: PageCollector = (post) => {
  onGameLoaded(({ Chat, EventHandler, Game }) => {
    if (
      Chat === undefined ||
      EventHandler === undefined ||
      Game === undefined
    ) {
      return;
    }
    const send = (): void => {
      const battles = readRooms(
        Object.values(Chat.Resource.Manager.getRooms()),
        { now: Date.now(), serverTime: Game.getServerTime() },
        htmlToText
      );
      // Not a sign that they are over: the chat may not be connected yet.
      if (battles.length > 0) {
        post({ battles, type: "upcoming-battles" });
      }
    };
    const sendSoon = createDelayedSend(send, ROOMS_DELAY_MS);
    EventHandler.listen(ROOM_SIGNALS, sendSoon);
    EventHandler.listen("fort_battle_end", (fortId: number | string) => {
      post({ fortId: Number(fortId), type: "upcoming-battle-ended" });
    });
    sendSoon();
  });
};
