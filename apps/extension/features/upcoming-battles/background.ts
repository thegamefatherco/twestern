import type { GameCall } from "@western/proxy/game-call-schema";

import { createServerUpdater } from "../../core/queued-update.ts";
import { createServerIds } from "../../core/server-id.ts";
import { loadActiveRules, watchActiveRules } from "../alerts/active-rules.ts";
import { checkBattleAlerts } from "../alerts/background.ts";
import { readBattleCall } from "../fort-battle/read-calls.ts";
import type { BackgroundFeature } from "../types.ts";
import { changeOf } from "./read-window.ts";
import { nextWake, updateBattles } from "./state.ts";
import type { BattlesChange, BattlesUpdate, UpcomingBattle } from "./state.ts";
import { upcomingBattlesItem } from "./storage.ts";

const updateServerBattles = createServerUpdater(
  upcomingBattlesItem,
  "the upcoming fort battles"
);

const alarmIds = createServerIds("upcoming-battles");

/** Wakes the background for the next reminder or start, even without a game tab. */
const scheduleNext = async (
  server: string,
  battles: readonly UpcomingBattle[],
  now: number
): Promise<void> => {
  const id = alarmIds.create(server);
  try {
    const rules = await loadActiveRules(server);
    const when = nextWake(battles, rules, now);
    await (when === null
      ? browser.alarms.clear(id)
      : browser.alarms.create(id, { when }));
  } catch (error) {
    console.error("[western] Could not schedule a fort battle", error);
  }
};

const applyChange = async (
  server: string,
  change: BattlesChange
): Promise<void> => {
  const now = Date.now();
  const updates: BattlesUpdate[] = [];
  await updateServerBattles(server, (state = []) => {
    const update = updateBattles(state, change, now);
    updates.push(update);
    return update.state;
  });
  // None when the stored battles couldn't be read: the alarm that is already set stays.
  for (const update of updates) {
    await scheduleNext(server, update.state, now);
    await checkBattleAlerts(server, update, now);
  }
};

/** Keeps the fort battles the player joined. Runs in the background. */
export const saveUpcomingBattles = async (
  server: string,
  battles: readonly UpcomingBattle[]
): Promise<void> => {
  await applyChange(server, { battles, type: "seen" });
};

/** Forgets a battle that is over. Runs in the background. */
export const endUpcomingBattle = async (
  server: string,
  fortId: number
): Promise<void> => {
  await applyChange(server, { fortId, type: "gone" });
};

/** When the background starts, because browsers may drop alarms, and when the alerts change. */
const checkAllServers = async (): Promise<void> => {
  try {
    const servers = Object.keys(await upcomingBattlesItem.getValue());
    await Promise.all(
      servers.map((server) => applyChange(server, { type: "time" }))
    );
  } catch (error) {
    console.error("[western] Could not check the fort battles", error);
  }
};

/** A battle's own window also says whether the player joined it. */
const readWindow = async (call: GameCall, server: string): Promise<void> => {
  const reading = readBattleCall(call, Date.now());
  const change = reading === null ? null : changeOf(reading);
  if (change !== null) {
    await applyChange(server, change);
  }
};

/** Follows the fort battles the player joined, and has the alerts checked when they are due. */
export const upcomingBattleTracking: BackgroundFeature = {
  id: "upcoming-battles",
  onGameCall: readWindow,
  setup: () => {
    browser.alarms.onAlarm.addListener(({ name }) => {
      const server = alarmIds.serverOf(name);
      if (server === null) {
        return;
      }
      void applyChange(server, { type: "time" });
    });
    watchActiveRules(() => {
      void checkAllServers();
    });
    void checkAllServers();
  },
};
