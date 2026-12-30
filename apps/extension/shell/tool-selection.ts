import { toolById } from "@/features/tools";

import type { ShellMode } from "./shell-mode.ts";

const STORAGE_KEY = "western.extension.tool";

export const toolIdFromHash = (): string => location.hash.replace(/^#/u, "");

/** A tab page opens the tool in its hash; otherwise the last tool used, or the default one. */
export const loadToolId = (mode: ShellMode): string => {
  if (mode === "tab" && toolIdFromHash() !== "") {
    return toolById(toolIdFromHash()).id;
  }
  try {
    return toolById(localStorage.getItem(STORAGE_KEY)).id;
  } catch {
    return toolById(null).id;
  }
};

export const saveToolId = (id: string): void => {
  try {
    localStorage.setItem(STORAGE_KEY, id);
  } catch {
    // Storage is unavailable: the panel opens on the default tool next time.
  }
};

/** The panel then opens on the default tool next time. */
export const forgetToolId = (): void => {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage is unavailable, so nothing was remembered.
  }
};

/** Opens a tool in a browser tab, for the game server the panel shows. */
export const openToolInTab = (id: string, server: string | null): void => {
  const query = server === null ? "" : `?${new URLSearchParams({ server })}`;
  void browser.tabs.create({
    url: browser.runtime.getURL(`/tools.html${query}#${id}`),
  });
};
