import type { WxtStorageItem } from "wxt/utils/storage";

import { useStorageItem } from "@/core/use-storage-item";

import { useGameServer } from "./game-server.tsx";

/**
 * What an item holds for the world in this tab: `undefined` until it has loaded, and `null`
 * without a world or without a stored value.
 */
export const useServerItem = <T>(
  item: WxtStorageItem<Record<string, T>, Record<string, unknown>>
): T | null | undefined => {
  const server = useGameServer();
  const servers = useStorageItem(item);
  if (servers === undefined) {
    return undefined;
  }
  return server === null ? null : (servers[server] ?? null);
};
