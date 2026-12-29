/**
 * Tags the panel's commands on their way to the game's page. Not the tag of the page's own
 * messages, which the content script would send back to the background.
 */
export const PANEL_SOURCE = "western-panel";

export const isPanelCommand = (data: unknown): data is object =>
  typeof data === "object" &&
  data !== null &&
  "source" in data &&
  data.source === PANEL_SOURCE;

/**
 * Listens to the panel's commands in the game's page. Any script there can forge one, so a feature
 * checks what it gets, and a command must not do more than such a script could do by itself.
 */
export const onPanelCommand = (handle: (command: object) => void): void => {
  window.addEventListener("message", ({ data, source }: MessageEvent) => {
    if (source === window && isPanelCommand(data)) {
      handle(data);
    }
  });
};
