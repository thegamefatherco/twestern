import type { ChatRoom } from "@western/types/parent/window.d";

import type { GameClock } from "../tasks/read-tasks.ts";
import type { UpcomingBattle } from "./state.ts";

const MS_PER_SECOND = 1000;

/** The battles that are still to come, of the chat rooms the player is in. */
export const readRooms = (
  rooms: readonly ChatRoom[],
  { now, serverTime }: GameClock,
  htmlToText: (html: string) => string
): UpcomingBattle[] => {
  const clockError = now - serverTime * MS_PER_SECOND;
  return rooms.flatMap(({ battleData, fortId, room, title }) => {
    const id = Number(fortId);
    const start = Number(battleData?.start);
    if (
      room !== "fortbattle" ||
      battleData === undefined ||
      battleData.isFinished ||
      !Number.isInteger(id) ||
      !Number.isFinite(start) ||
      start + clockError <= now
    ) {
      return [];
    }
    return [
      {
        fortId: id,
        name: htmlToText(title ?? "") || null,
        side:
          battleData.defense === undefined
            ? null
            : battleData.defense
              ? "defense"
              : "attack",
        startsAt: start + clockError,
      },
    ];
  });
};
