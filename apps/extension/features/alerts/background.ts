import type { PlayerSnapshot } from "@western/player/snapshot-schema";
import {
  GAME_PAGE_PATTERNS,
  GAME_PATH,
  gameServerOf,
} from "@western/proxy/domains";

import { createQueuedUpdater } from "../../core/queued-update.ts";
import { createServerIds } from "../../core/server-id.ts";
import { playersItem } from "../player/storage.ts";
import type { TasksUpdate } from "../tasks/state.ts";
import type { BackgroundFeature } from "../types.ts";
import { textOf } from "./alert-text.ts";
import { playSound } from "./play-sound.ts";
import { alertRulesItem, alertSoundsItem, alertStateItem } from "./storage.ts";
import { EMPTY_ALERT_STATE, updateAlerts } from "./update-alerts.ts";
import type { Alert, AlertChange } from "./update-alerts.ts";

const notificationIds = createServerIds("alerts");

const updateAllStates = createQueuedUpdater(alertStateItem, "the alerts");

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
    const sounds = await alertSoundsItem.getValue();
    await Promise.all(
      [...soundIds].map(async (id) => {
        const sound = sounds[id];
        // None when the user deleted it.
        if (sound !== undefined && (await playSound(sound.dataUrl))) {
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
    const rules = (await alertRulesItem.getValue())[server] ?? [];
    const alerts: Alert[] = [];
    await updateAllStates((servers) => {
      const update = updateAlerts(
        servers[server] ?? EMPTY_ALERT_STATE,
        rules,
        change
      );
      alerts.push(...update.alerts);
      return { ...servers, [server]: update.state };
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
    const tabs = await browser.tabs.query({ url: GAME_PAGE_PATTERNS });
    const tab = tabs.find(({ url }) => gameServerOf(url) === server);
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
    // The tasks feature does the same for the queue, which also depends on the time.
    alertRulesItem.watch(() => {
      void checkAllPlayers();
    });
  },
};
