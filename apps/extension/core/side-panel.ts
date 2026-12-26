import { GAME_PAGE_PATTERNS, gameServerOf } from "@western/proxy/domains";

const PANEL_PATH = "sidepanel.html";

/** Enables the panel and the button on game tabs, and disables (and closes) them elsewhere. */
const syncTab = async (
  tabId: number,
  url: string | undefined
): Promise<void> => {
  try {
    if (gameServerOf(url) === null) {
      await Promise.all([
        browser.sidePanel.setOptions({ enabled: false, tabId }),
        browser.action.disable(tabId),
      ]);
      return;
    }
    await Promise.all([
      browser.sidePanel.setOptions({ enabled: true, path: PANEL_PATH, tabId }),
      browser.action.enable(tabId),
    ]);
  } catch (error) {
    // Such as when the tab was closed in the meantime.
    console.error("[western] Could not update the panel of a tab", error);
  }
};

/** Off by default everywhere; game tabs opt in. */
const configure = async (): Promise<void> => {
  try {
    await Promise.all([
      browser.sidePanel.setOptions({ enabled: false }),
      browser.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }),
      browser.action.disable(),
    ]);
    const gameTabs = await browser.tabs.query({ url: GAME_PAGE_PATTERNS });
    await Promise.all(
      gameTabs.map(async (tab) => {
        if (tab.id !== undefined) {
          await syncTab(tab.id, tab.url);
        }
      })
    );
  } catch (error) {
    console.error("[western] Could not set up the side panel", error);
  }
};

/** Offers the side panel on game tabs only. Runs in the background. */
export const syncSidePanel = (): void => {
  // Firefox has no side panel API: there the panel is a sidebar, opened from the button.
  if (browser.sidePanel === undefined) {
    browser.action.onClicked.addListener(() => {
      void (
        browser as unknown as {
          sidebarAction: { toggle: () => Promise<void> };
        }
      ).sidebarAction.toggle();
    });
    return;
  }
  browser.runtime.onInstalled.addListener(() => {
    void configure();
  });
  browser.runtime.onStartup.addListener(() => {
    void configure();
  });
  browser.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
    if (changeInfo.url !== undefined || changeInfo.status === "complete") {
      void syncTab(tabId, tab.url);
    }
  });
};
