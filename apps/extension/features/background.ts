import { dispatchGameCall } from "../core/game-calls.ts";
import { alertNotifications, checkPlayerAlerts } from "./alerts/background.ts";
import { faroBlocking } from "./faro/background.ts";
import {
  fortBattleTracking,
  saveBattleWindows,
  saveFinishedBattle,
  saveFortMap,
  saveLiveBattle,
  savePastBattle,
} from "./fort-battle/background.ts";
import {
  fortTeamSharing,
  saveOwnOrder,
  syncTeam,
} from "./fort-team/background.ts";
import { gameCallLog } from "./game-calls/dev-log.ts";
import { saveGear, saveItemCatalog } from "./items/background.ts";
import type { PageMessage } from "./messages.ts";
import { savePlayer } from "./player/background.ts";
import { saveShopItems, saveShopRun } from "./shop/background.ts";
import { saveTasks, taskTracking } from "./tasks/background.ts";
import type { BackgroundFeature } from "./types.ts";
import {
  endUpcomingBattle,
  saveUpcomingBattles,
  upcomingBattleTracking,
} from "./upcoming-battles/background.ts";

/** Features with a part in the background. Bodies of game calls aren't stored anywhere by default. */
const BACKGROUND_FEATURES: readonly BackgroundFeature[] = [
  alertNotifications,
  faroBlocking,
  fortBattleTracking,
  fortTeamSharing,
  taskTracking,
  upcomingBattleTracking,
  ...(import.meta.env.DEV ? [gameCallLog] : []),
];

const GAME_CALL_HANDLERS = BACKGROUND_FEATURES.flatMap((feature) =>
  feature.onGameCall === undefined ? [] : [feature.onGameCall]
);

/** Runs each feature's setup; one that fails doesn't stop the others. */
export const setupFeatures = (): void => {
  for (const feature of BACKGROUND_FEATURES) {
    try {
      feature.setup?.();
    } catch (error) {
      console.error(`[western] Could not set up ${feature.id}`, error);
    }
  }
};

/** Hands a validated page message to the feature that owns its type. */
export const routePageMessage = async (
  message: PageMessage,
  server: string
): Promise<void> => {
  switch (message.type) {
    case "fort-battle-alive": {
      await syncTeam(server);
      return;
    }
    case "fort-battle-finished": {
      await saveFinishedBattle(server, message.fortId, message.results);
      return;
    }
    case "fort-battle-live": {
      await saveLiveBattle(server, message.battle);
      return;
    }
    case "fort-battle-map": {
      await saveFortMap(server, message.fortId, message.map);
      return;
    }
    case "fort-battle-order": {
      await saveOwnOrder(server, message.order);
      return;
    }
    case "fort-battle-past": {
      await savePastBattle(server, message.response, message.map);
      return;
    }
    case "fort-battle-windows": {
      await saveBattleWindows(server, message.windows);
      return;
    }
    case "game-call": {
      await dispatchGameCall(GAME_CALL_HANDLERS, message.call, server);
      return;
    }
    case "gear": {
      await saveGear(server, { build: message.build, gear: message.gear });
      return;
    }
    case "item-catalog": {
      await saveItemCatalog(server, message.catalog);
      return;
    }
    case "player": {
      await savePlayer(server, message.player);
      await checkPlayerAlerts(server, message.player);
      return;
    }
    case "shop-items": {
      await saveShopItems(server, message.items);
      return;
    }
    case "shop-run": {
      await saveShopRun(server, message.run);
      return;
    }
    case "tasks": {
      await saveTasks(server, message.tasks);
      return;
    }
    case "upcoming-battle-ended": {
      await endUpcomingBattle(server, message.fortId);
      return;
    }
    case "upcoming-battles": {
      await saveUpcomingBattles(server, message.battles);
      return;
    }
    default: {
      // A new message type fails type-checking here until it has a case.
      const unhandled: never = message;
      throw new Error(`Unhandled page message: ${JSON.stringify(unhandled)}`);
    }
  }
};
