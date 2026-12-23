import { GAME_PATH, gameServerOf } from "@western/proxy/domains";
import { createContext, use, useEffect, useState } from "react";
import type { ReactNode } from "react";

import type { ShellMode } from "./shell-mode.ts";

const GameServer = createContext<string | null>(null);

/** The game server in the side panel's window, or null when its active tab shows something else. */
export const useGameServer = (): string | null => use(GameServer);

/** The server a tab page was opened for (`tools.html?server=<host>`), when it is a game server. */
const serverFromQuery = (): string | null => {
  const host = new URLSearchParams(location.search).get("server");
  return host === null ? null : gameServerOf(`https://${host}${GAME_PATH}`);
};

/** Follows the active tab, so every tool reads the server from one set of listeners. */
const useActiveTabServer = (isEnabled: boolean): string | null => {
  const [server, setServer] = useState<string | null>(null);

  useEffect(() => {
    if (!isEnabled) {
      return;
    }
    let isActive = true;
    const update = async (): Promise<void> => {
      const [tab] = await browser.tabs.query({
        active: true,
        currentWindow: true,
      });
      if (isActive) {
        setServer(gameServerOf(tab?.url));
      }
    };
    const onChange = (): void => {
      void update();
    };
    onChange();
    browser.tabs.onActivated.addListener(onChange);
    browser.tabs.onUpdated.addListener(onChange);
    return () => {
      isActive = false;
      browser.tabs.onActivated.removeListener(onChange);
      browser.tabs.onUpdated.removeListener(onChange);
    };
  }, [isEnabled]);

  return server;
};

/**
 * In the panel the server follows the active tab. In a tab page the active tab is the page
 * itself, so the server comes from its URL instead.
 */
export const GameServerProvider = ({
  children,
  mode,
}: {
  children: ReactNode;
  mode: ShellMode;
}) => {
  const activeTabServer = useActiveTabServer(mode === "panel");
  // A tab page's URL doesn't change its query, so reading it on each render is enough.
  const server = mode === "panel" ? activeTabServer : serverFromQuery();
  return <GameServer value={server}>{children}</GameServer>;
};
