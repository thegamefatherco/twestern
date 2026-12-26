import { playersItem } from "@/features/player/storage";
import { useServerItem } from "@/shell/use-server-item";

import { Overview } from "./overview.tsx";
import { currentWindow } from "./state.ts";
import { fortBattlesItem } from "./storage.ts";

export const FortBattleTool = () => {
  const state = useServerItem(fortBattlesItem);
  const player = useServerItem(playersItem);
  // Nothing to show yet: an empty state here would flash before the battle.
  if (state === undefined) {
    return null;
  }
  const current = currentWindow(state ?? []);
  return (
    <div className="flex flex-col gap-4 p-3">
      <Overview
        map={current?.map ?? null}
        ownId={player?.id ?? null}
        view={current?.view ?? null}
      />
    </div>
  );
};
