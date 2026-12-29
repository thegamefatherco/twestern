import { GAME_PAGE_PATTERNS, gameServerOf } from "@western/proxy/domains";

import { PANEL_SOURCE } from "./panel-command.ts";

/** The tabs with a world's game page, those in front first. */
export const gameTabsOf = async (
  server: string
): Promise<Browser.tabs.Tab[]> => {
  const tabs = await browser.tabs.query({ url: GAME_PAGE_PATTERNS });
  return tabs
    .filter(({ url }) => gameServerOf(url) === server)
    .toSorted((a, b) => Number(b.active) - Number(a.active));
};

const sendTo = async (
  { id }: Browser.tabs.Tab,
  command: object
): Promise<boolean> => {
  if (id === undefined) {
    return false;
  }
  try {
    await browser.tabs.sendMessage(id, { ...command, source: PANEL_SOURCE });
    return true;
  } catch (error) {
    // The page was opened before the extension was installed or updated.
    console.error("[western] Could not reach the game", error);
    return false;
  }
};

/** Sends a command to one tab of a world, so it is done once. Resolves to whether it arrived. */
export const sendToGame = async (
  server: string,
  command: object
): Promise<boolean> => {
  const [tab] = await gameTabsOf(server);
  return tab !== undefined && (await sendTo(tab, command));
};

/** Sends a command to every tab of a world. Resolves to whether it arrived in any. */
export const sendToAllGameTabs = async (
  server: string,
  command: object
): Promise<boolean> => {
  const tabs = await gameTabsOf(server);
  const sent = await Promise.all(tabs.map((tab) => sendTo(tab, command)));
  return sent.includes(true);
};
