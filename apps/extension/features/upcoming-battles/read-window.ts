import type { BattleReading } from "../fort-battle/read-calls.ts";
import { battleWindowUid, fortIdOf } from "../fort-battle/window-uid.ts";
import type { BattlesChange } from "./state.ts";

/**
 * What a battle's window says about the battles the player joined, or null for nothing. A maneuver
 * is only practice, and has a window of its own at the same fort.
 */
export const changeOf = (reading: BattleReading): BattlesChange | null => {
  if (reading.type === "results-list") {
    return null;
  }
  const fortId = fortIdOf(reading.uid);
  if (fortId === null || reading.uid !== battleWindowUid(fortId, false)) {
    return null;
  }
  switch (reading.type) {
    case "waiting": {
      const { ownSide: side, startsAt } = reading;
      return {
        battles: [{ fortId, name: null, side, startsAt }],
        type: "seen",
      };
    }
    // The player can still join, or there is no battle, so it isn't one they joined.
    case "none":
    case "open": {
      return { fortId, type: "gone" };
    }
    case "players":
    case "started": {
      return null;
    }
    default: {
      const unhandled: never = reading;
      throw new Error(`Unhandled reading: ${JSON.stringify(unhandled)}`);
    }
  }
};
