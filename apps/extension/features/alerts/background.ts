import type { PlayerSnapshot } from "@western/player/snapshot-schema";
import { GAME_PATH } from "@western/proxy/domains";

import { gameTabsOf } from "../../core/game-tab.ts";
import { createServerUpdater } from "../../core/queued-update.ts";
import { createServerIds } from "../../core/server-id.ts";
import { playersItem } from "../player/storage.ts";
import type { TasksUpdate } from "../tasks/state.ts";
import type { BackgroundFeature } from "../types.ts";
import type { BattlesUpdate } from "../upcoming-battles/state.ts";
import { loadActiveRules, watchActiveRules } from "./active-rules.ts";
import { textOf } from "./alert-text.ts";
import { playSound } from "./play-sound.ts";
import {
  alertOptionsItem,
  alertSoundsItem,
  alertStateItem,
} from "./storage.ts";
import { EMPTY_ALERT_STATE, updateAlerts } from "./update-alerts.ts";
import type { Alert, AlertChange } from "./update-alerts.ts";

const notificationIds = createServerIds("alerts");

const updateState = createServerUpdater(alertStateItem, "the alerts' state");

/** Plays each of the alerts' sounds once. Resolves to the ids of those that started. */
const playSounds = async (
  alerts: readonly Alert[]
): Promise<ReadonlySet<string>> => {
  const started = new Set<string>();
  const soundIds = new Set(
    alerts.flatMap(({ soundId }) => (soundId === undefined ? [] : [soundId]))
  );
  if (soundIds.size === 0) {
    return started;
  }
  try {
    const [sounds, { volume }] = await Promise.all([
      alertSoundsItem.getValue(),
      alertOptionsItem.getValue(),
    ]);
    await Promise.all(
      [...soundIds].map(async (id) => {
        const sound = sounds[id];
        // None when the user deleted it.
        if (sound !== undefined && (await playSound(sound.dataUrl, volume))) {
          started.add(id);
        }
      })
    );
  } catch (error) {
    console.error("[western] Could not play the alerts' sounds", error);
  }
  return started;
};

const notify = async (
  server: string,
  alert: Alert,
  hasOwnSound: boolean
): Promise<void> => {
  const { message, title } = textOf(alert);
  try {
    // One id per alert and job, so a repeated alert replaces the previous one.
    await browser.notifications.create(
      notificationIds.create(server, alert.key),
      {
        iconUrl: browser.runtime.getURL("/icon/128.png"),
        message: `${message}\n${server}`,
        priority: 2,
        title,
        type: "basic",
        // Only where offscreen pages exist (Chrome): Firefox doesn't document this option.
        ...(hasOwnSound && browser.offscreen !== undefined && { silent: true }),
      }
    );
  } catch (error) {
    console.error("[western] Could not show a notification", error);
  }
};

const checkAlerts = async (
  server: string,
  change: AlertChange
): Promise<void> => {
  try {
    const rules = await loadActiveRules(server);
    const alerts: Alert[] = [];
    await updateState(server, (state = EMPTY_ALERT_STATE) => {
      const update = updateAlerts(state, rules, change);
      alerts.push(...update.alerts);
      return update.state;
    });
    // First, so an alert whose sound doesn't play still makes the browser's own.
    const started = await playSounds(alerts);
    await Promise.all(
      alerts.map((alert) =>
        notify(
          server,
          alert,
          alert.soundId !== undefined && started.has(alert.soundId)
        )
      )
    );
  } catch (error) {
    console.error("[western] Could not check the alerts", error);
  }
};

/** Notifies about cash, health, energy and levels. Runs in the background. */
export const checkPlayerAlerts = async (
  server: string,
  player: PlayerSnapshot
): Promise<void> => {
  await checkAlerts(server, { player, type: "player" });
};

/** Notifies about the queue and job motivations. Runs in the background. */
export const checkTaskAlerts = async (
  server: string,
  update: TasksUpdate
): Promise<void> => {
  await checkAlerts(server, { type: "tasks", update });
};

/** Notifies about fort battles. Runs in the background. */
export const checkBattleAlerts = async (
  server: string,
  update: BattlesUpdate,
  now: number
): Promise<void> => {
  await checkAlerts(server, { now, type: "battles", update });
};

const checkAllPlayers = async (): Promise<void> => {
  try {
    const players = Object.entries(await playersItem.getValue());
    await Promise.all(
      players.map(([server, player]) => checkPlayerAlerts(server, player))
    );
  } catch (error) {
    console.error("[western] Could not check the players", error);
  }
};

const openGame = async (server: string): Promise<void> => {
  try {
    const [tab] = await gameTabsOf(server);
    if (tab?.id === undefined) {
      await browser.tabs.create({ url: `https://${server}${GAME_PATH}` });
      return;
    }
    await browser.tabs.update(tab.id, { active: true });
    await browser.windows.update(tab.windowId, { focused: true });
  } catch (error) {
    console.error("[western] Could not open the game", error);
  }
};

/** Opens the game from a notification, and checks the players when the alerts change. */
export const alertNotifications: BackgroundFeature = {
  id: "alerts",
  setup: () => {
    browser.notifications.onClicked.addListener((id) => {
      const server = notificationIds.serverOf(id);
      if (server === null) {
        return;
      }
      void browser.notifications.clear(id);
      void openGame(server);
    });
    // The queue and the fort battles also depend on the time, so their features do it themselves.
    watchActiveRules(() => {
      void checkAllPlayers();
    });
  },
};
