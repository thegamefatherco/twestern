import { collectFortBattles } from "./fort-battle/page.ts";
import { captureGameCalls } from "./game-calls/page.ts";
import { collectItems } from "./items/page.ts";
import { collectPlayer } from "./player/page.ts";
import { collectShop } from "./shop/page.ts";
import { collectTasks } from "./tasks/page.ts";
import type { PageCollector } from "./types.ts";
import { collectUpcomingBattles } from "./upcoming-battles/page.ts";

/**
 * Features that read the game page, in its own JavaScript world: no extension APIs here, only
 * messages through `post`. They run before any of the game's scripts.
 */
export const PAGE_COLLECTORS: readonly PageCollector[] = [
  captureGameCalls,
  collectFortBattles,
  collectItems,
  collectPlayer,
  collectShop,
  collectTasks,
  collectUpcomingBattles,
];
