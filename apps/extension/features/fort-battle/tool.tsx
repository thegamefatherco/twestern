import { useMemo, useState } from "react";

import { playersItem } from "@/features/player/storage";
import { useGameServer } from "@/shell/game-server";
import { useServerItem } from "@/shell/use-server-item";

import { LiveView } from "./live-view.tsx";
import { Overview } from "./overview.tsx";
import { ReplayActions } from "./replay-actions.tsx";
import type { SavableReplay } from "./replay-actions.tsx";
import type { ReplayFile } from "./replay-file.ts";
import { currentWindow, replayOf } from "./state.ts";
import type { BattleWindow } from "./state.ts";
import { fortBattlesItem } from "./storage.ts";

const savableOf = (
  current: BattleWindow | null,
  server: string | null
): SavableReplay | null => {
  const map = current?.map;
  const replay = replayOf(current?.view ?? null);
  return map === undefined || replay === null || server === null
    ? null
    : { map, replay, server };
};

/** A battle from a file, beginning with its first round. */
const OpenedReplay = ({
  file: { map, replay, server },
  playerId,
}: {
  file: ReplayFile;
  playerId: number | null;
}) => {
  // On another world, the same number is another player.
  const isOwnWorld = useGameServer() === server;
  // Whoever saved it may have fought on the other side.
  const shown = useMemo(() => {
    const own = replay.fighters.find(({ id }) => id === playerId);
    return { ...replay, ownSide: isOwnWorld ? (own?.side ?? null) : null };
  }, [isOwnWorld, playerId, replay]);
  return (
    <LiveView
      map={map}
      nextRoundAt={null}
      ownId={isOwnWorld ? playerId : null}
      replay={shown}
      startIndex={0}
    />
  );
};

export const FortBattleTool = () => {
  const state = useServerItem(fortBattlesItem);
  const player = useServerItem(playersItem);
  const server = useGameServer();
  /** Only here: a file stays with the user, and nothing of it is stored. */
  const [opened, setOpened] = useState<ReplayFile | null>(null);
  // Nothing to show yet: an empty state here would flash before the battle.
  if (state === undefined) {
    return null;
  }
  const current = currentWindow(state ?? []);
  const playerId = player?.id ?? null;
  return (
    // The layout follows the room there is, in the side panel and in a tab.
    <div className="@container/battle p-3">
      <div className="flex flex-col gap-4">
        <ReplayActions
          onOpen={setOpened}
          opened={opened}
          savable={savableOf(current, server)}
        />
        {opened === null ? (
          <Overview
            // Each battle starts at its latest round, with nobody picked.
            key={current?.uid}
            map={current?.map ?? null}
            ownId={playerId}
            view={current?.view ?? null}
          />
        ) : (
          <OpenedReplay
            file={opened}
            key={opened.savedAt}
            playerId={playerId}
          />
        )}
      </div>
    </div>
  );
};
