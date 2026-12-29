import { z } from "zod";

import { pageMessageOf } from "../../core/page-message.ts";
import { BATTLE_SIDES } from "../fort-battle/battle.ts";

/** Far more than a player can join; the panel shows every one. */
const MAX_BATTLES = 100;
const MAX_NAME_LENGTH = 200;

/** Fort battles the player joined, from the game's chat rooms. */
export const upcomingBattlesMessageSchema = pageMessageOf("upcoming-battles", {
  battles: z
    .array(
      z.object({
        fortId: z.number().int().positive(),
        /** Plain text, chosen by the fort's owners. */
        name: z.string().min(1).max(MAX_NAME_LENGTH).nullable(),
        side: z.enum(BATTLE_SIDES).nullable(),
        startsAt: z.number().positive(),
      })
    )
    .max(MAX_BATTLES),
});

/** The game says that a fort's battle is over. */
export const upcomingBattleEndedMessageSchema = pageMessageOf(
  "upcoming-battle-ended",
  { fortId: z.number().int().positive() }
);
