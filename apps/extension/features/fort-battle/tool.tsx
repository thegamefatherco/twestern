import { useStorageItem } from "@/core/use-storage-item";
import { useGameServer } from "@/shell/game-server";

import { Overview } from "./overview.tsx";
import { currentView } from "./state.ts";
import { fortBattlesItem } from "./storage.ts";

export const FortBattleTool = () => {
  const server = useGameServer();
  const servers = useStorageItem(fortBattlesItem);
  // Nothing to show yet: an empty state here would flash before the battle.
  if (servers === undefined) {
    return null;
  }
  return (
    <div className="flex flex-col gap-4 p-3">
      <Overview
        view={server === null ? null : currentView(servers[server] ?? [])}
      />
    </div>
  );
};
