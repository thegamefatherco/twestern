import { z } from "zod";

import {
  fortBattleAliveMessageSchema,
  fortBattleFinishedMessageSchema,
  fortBattleLiveMessageSchema,
  fortBattleMapMessageSchema,
  fortBattleOrderMessageSchema,
  fortBattlePastMessageSchema,
  fortBattleWindowsMessageSchema,
} from "./fort-battle/messages.ts";
import { gameCallMessageSchema } from "./game-calls/messages.ts";
import {
  gearMessageSchema,
  itemCatalogMessageSchema,
} from "./items/messages.ts";
import { playerMessageSchema } from "./player/messages.ts";
import {
  shopItemsMessageSchema,
  shopRunMessageSchema,
} from "./shop/messages.ts";
import { tasksMessageSchema } from "./tasks/messages.ts";
import {
  upcomingBattleEndedMessageSchema,
  upcomingBattlesMessageSchema,
} from "./upcoming-battles/messages.ts";

/**
 * What the page collectors (features/page.ts) post. Any script on the page can post messages, so
 * the background validates them, and takes the server from the tab rather than from the message.
 * A feature that sends data from the page adds its schema here and a case in features/background.ts.
 */
export const pageMessageSchema = z.discriminatedUnion("type", [
  fortBattleAliveMessageSchema,
  fortBattleFinishedMessageSchema,
  fortBattleLiveMessageSchema,
  fortBattleMapMessageSchema,
  fortBattleOrderMessageSchema,
  fortBattlePastMessageSchema,
  fortBattleWindowsMessageSchema,
  gameCallMessageSchema,
  gearMessageSchema,
  itemCatalogMessageSchema,
  playerMessageSchema,
  shopItemsMessageSchema,
  shopRunMessageSchema,
  tasksMessageSchema,
  upcomingBattleEndedMessageSchema,
  upcomingBattlesMessageSchema,
]);

export type PageMessage = z.infer<typeof pageMessageSchema>;
