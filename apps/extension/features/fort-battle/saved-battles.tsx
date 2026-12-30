import { ArchiveIcon } from "@phosphor-icons/react/Archive";
import { TrashIcon } from "@phosphor-icons/react/Trash";
import { Button } from "@western/ui/components/button";
import { EmptyState } from "@western/ui/components/empty-state";
import { useEffect, useState } from "react";

import { useStorageItem } from "@/core/use-storage-item";

import { Section } from "./battle-parts.tsx";
import { deleteBattle, listBattles, watchBattles } from "./battle-store.ts";
import type { BattleSummary } from "./saved-battle.ts";
import { recordBattlesItem } from "./storage.ts";

const DATE_FORMAT = new Intl.DateTimeFormat("en", {
  dateStyle: "medium",
  timeStyle: "short",
});

const countText = (count: number, what: string): string =>
  `${count} ${count === 1 ? "round" : "rounds"} ${what}`;

const coverageText = ({
  isFinished,
  missingRounds,
  roundsWithoutShots,
}: BattleSummary): string => {
  const gaps = [
    ...(missingRounds === 0 ? [] : [countText(missingRounds, "missing")]),
    ...(roundsWithoutShots === 0
      ? []
      : [countText(roundsWithoutShots, "without shots")]),
    ...(isFinished ? [] : ["the end may be missing"]),
  ];
  return gaps.length === 0 ? "Complete" : gaps.join(" · ");
};

const SavedBattleRow = ({
  battle,
  onOpen,
}: {
  battle: BattleSummary;
  onOpen: (id: string) => void;
}) => {
  const [isAsking, setIsAsking] = useState(false);
  const [hasFailed, setHasFailed] = useState(false);
  const { fortId, id, lastRound, playerCounts, server, startedAt } = battle;
  const date = DATE_FORMAT.format(startedAt);

  const remove = async (): Promise<void> => {
    try {
      await deleteBattle(id);
    } catch (error) {
      console.error("[western] Could not delete a fort battle", error);
      setHasFailed(true);
      setIsAsking(false);
    }
  };

  return (
    <li className="flex flex-col gap-2 border p-2 text-xs">
      <div className="flex flex-wrap items-center gap-2">
        <div className="min-w-0 flex-1 basis-48">
          <p className="font-medium">
            {date} · Fort {fortId}
          </p>
          <p className="text-muted-foreground tabular-nums">
            {server} · {playerCounts.attack} against {playerCounts.defense} · up
            to round {lastRound}
          </p>
          <p className="text-muted-foreground tabular-nums">
            {coverageText(battle)}
          </p>
        </div>
        <Button
          aria-label={`Open the battle of ${date}`}
          onClick={() => {
            onOpen(id);
          }}
          size="sm"
          variant="outline"
        >
          Open
        </Button>
        <Button
          aria-label={`Delete the battle of ${date}`}
          onClick={() => {
            setIsAsking(true);
          }}
          size="icon-sm"
          title="Delete"
          variant="ghost"
        >
          <TrashIcon aria-hidden />
        </Button>
      </div>
      {isAsking ? (
        <div className="flex flex-wrap items-center gap-2" role="alert">
          <p className="flex-1 basis-48">
            Delete this battle? It can&apos;t be undone.
          </p>
          <Button
            onClick={() => {
              void remove();
            }}
            size="sm"
            variant="destructive"
          >
            Delete
          </Button>
          <Button
            onClick={() => {
              setIsAsking(false);
            }}
            size="sm"
            variant="outline"
          >
            Keep
          </Button>
        </div>
      ) : null}
      {hasFailed ? (
        <p className="text-destructive" role="alert">
          Could not delete the battle. Try again.
        </p>
      ) : null}
    </li>
  );
};

/** The battles on the disk, `undefined` until they have loaded. */
const useSavedBattles = (): BattleSummary[] | undefined => {
  const [battles, setBattles] = useState<BattleSummary[]>();
  useEffect(() => {
    let isActive = true;
    const load = async (): Promise<void> => {
      let next: BattleSummary[] = [];
      try {
        next = await listBattles();
      } catch (error) {
        console.error("[western] Could not read the saved battles", error);
      }
      if (isActive) {
        setBattles(next);
      }
    };
    const unwatch = watchBattles(() => {
      void load();
    });
    void load();
    return () => {
      isActive = false;
      unwatch();
    };
  }, []);
  return battles;
};

/** Every battle that was recorded and not deleted, of all worlds. */
export const SavedBattles = ({ onOpen }: { onOpen: (id: string) => void }) => {
  const battles = useSavedBattles();
  const isRecording = useStorageItem(recordBattlesItem);
  if (battles === undefined || isRecording === undefined) {
    return null;
  }
  return battles.length === 0 ? (
    <EmptyState
      description={
        isRecording
          ? "Open a fort battle in the game while it runs, and Western saves it here."
          : "Recording is off. Turn it on in Settings, and Western saves the battles you watch here."
      }
      icon={ArchiveIcon}
      title="No saved battles yet"
    />
  ) : (
    <Section title="Saved battles">
      <ul className="flex flex-col gap-2">
        {battles.map((battle) => (
          <SavedBattleRow battle={battle} key={battle.id} onOpen={onOpen} />
        ))}
      </ul>
    </Section>
  );
};
