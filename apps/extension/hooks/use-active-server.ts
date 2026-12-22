import { gameServerOf } from "@western/proxy/domains";
import { useEffect, useState } from "react";

/** The game server in this window's active tab, or null when it shows something else. */
export const useActiveServer = (): string | null => {
  const [server, setServer] = useState<string | null>(null);

  useEffect(() => {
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
  }, []);

  return server;
};
