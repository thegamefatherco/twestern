import { useMemo, useState } from "react";

import { playersItem } from "@/features/player/storage";
import { useGameServer } from "@/shell/game-server";
import { useServerItem } from "@/shell/use-server-item";

import { changeBattle } from "./battle-store.ts";
import { addedText, combineFiles } from "./combine-files.ts";
import type { NamedBattle, RecordedBattle } from "./combine-files.ts";
import { LiveView } from "./live-view.tsx";
import { Overview } from "./overview.tsx";
import { ReplayActions } from "./replay-actions.tsx";
import type { FilesOutcome } from "./replay-actions.tsx";
import type { ReplayFile } from "./replay-file.ts";
import { SavedBattles } from "./saved-battles.tsx";
import { currentWindow } from "./state.ts";
import type { BattleView } from "./state.ts";
import { fortBattlesItem } from "./storage.ts";
import { useSavedBattle } from "./use-saved-battle.ts";

/** What the user looks at instead of the battle in the game. */
type Opened =
  /** From the user's files. Only here: nothing of it is stored. */
  | { file: ReplayFile; type: "file" }
  | { id: string; type: "saved" }
  | { type: "list" };

const savedIdOf = (
  opened: Opened | null,
  view: BattleView | null
): string | null => {
  if (opened !== null) {
    return opened.type === "saved" ? opened.id : null;
  }
  return view?.stage === "live" || view?.stage === "results"
    ? (view.savedId ?? null)
    : null;
};

/** A battle from the past, beginning with its first round. */
const PastBattle = ({
  battle: { map, replay, server },
  playerId,
}: {
  battle: RecordedBattle;
  playerId: number | null;
}) => {
  // On another world, the same number is another player.
  const isOwnWorld = useGameServer() === server;
  // Whoever recorded it may have fought on the other side.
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
      startRound={0}
    />
  );
};

const NOT_THERE: FilesOutcome = {
  message: "",
  problems: ["This battle was deleted, so nothing was added."],
};

/** Adds files to a battle on the disk. */
const addToSaved = async (
  id: string,
  files: readonly NamedBattle[],
  isLive: boolean
): Promise<FilesOutcome> => {
  let outcome = NOT_THERE;
  await changeBattle(id, (saved) => {
    const { battle, problems } = combineFiles(saved, files);
    outcome = {
      message:
        problems.length === files.length
          ? ""
          : addedText(saved.replay, battle.replay, isLive),
      problems,
    };
    return battle;
  });
  return outcome;
};

export const FortBattleTool = () => {
  const state = useServerItem(fortBattlesItem);
  const player = useServerItem(playersItem);
  const [opened, setOpened] = useState<Opened | null>(null);
  const current = currentWindow(state ?? []);
  const view = current?.view ?? null;
  const savedId = savedIdOf(opened, view);
  const saved = useSavedBattle(savedId);
  // Nothing to show yet: an empty state here would flash before the battle.
  if (state === undefined) {
    return null;
  }
  const playerId = player?.id ?? null;
  const battle = opened?.type === "file" ? opened.file : (saved ?? null);

  const add = async (files: readonly NamedBattle[]): Promise<FilesOutcome> => {
    if (opened?.type === "file") {
      const { file } = opened;
      const combined = combineFiles(file, files);
      setOpened({ file: combined.battle, type: "file" });
      return {
        message:
          combined.problems.length === files.length
            ? ""
            : addedText(file.replay, combined.battle.replay, false),
        problems: combined.problems,
      };
    }
    return savedId === null
      ? NOT_THERE
      : await addToSaved(
          savedId,
          files,
          opened === null && view?.stage === "live"
        );
  };

  const showView = () => {
    if (opened === null) {
      return (
        <Overview
          // Each battle starts at its latest round, with nobody picked.
          key={current?.uid}
          map={current?.map ?? null}
          ownId={playerId}
          saved={saved ?? null}
          view={view}
        />
      );
    }
    if (opened.type === "list") {
      return (
        <SavedBattles
          onOpen={(id) => {
            setOpened({ id, type: "saved" });
          }}
        />
      );
    }
    return battle === null ? null : (
      <PastBattle
        battle={battle}
        key={opened.type === "saved" ? opened.id : opened.file.savedAt}
        playerId={playerId}
      />
    );
  };

  return (
    // The layout follows the room there is, in the side panel and in a tab.
    <div className="@container/battle p-3">
      <div className="flex flex-col gap-4">
        <ReplayActions
          battle={battle}
          onAdd={add}
          onClose={
            opened === null
              ? undefined
              : () => {
                  setOpened(null);
                }
          }
          onOpen={(file) => {
            setOpened({ file, type: "file" });
          }}
          onShowSaved={() => {
            setOpened({ type: "list" });
          }}
          savedId={savedId}
        />
        {showView()}
      </div>
    </div>
  );
};
