import { FlagIcon } from "@phosphor-icons/react/Flag";
import { EmptyState } from "@western/ui/components/empty-state";

import { useStorageItem } from "@/core/use-storage-item";

import type { FortMap } from "./battle.ts";
import { LiveView } from "./live-view.tsx";
import { toReplay } from "./replay.ts";
import { ResultsView } from "./results-view.tsx";
import type { SavedBattle } from "./saved-battle.ts";
import type { BattleView } from "./state.ts";
import { recordBattlesItem } from "./storage.ts";
import { OpenView, WaitingView } from "./waiting-view.tsx";

const RecordingOff = () =>
  useStorageItem(recordBattlesItem) === false ? (
    <p className="text-muted-foreground text-xs">
      Recording is off, so you only see the latest round. You can turn it on in
      Settings.
    </p>
  ) : null;

/** The fort battle in front in the game, at whichever stage it is. */
export const Overview = ({
  map,
  ownId,
  recorded,
  view,
}: {
  /** `null` until the game has it. */
  map: FortMap | null;
  /** The user's own player; `null` when unknown. */
  ownId: number | null;
  /**
   * The battle in the view with all its rounds, from the disk or the game's log; `null` until it
   * has loaded, or without one.
   */
  recorded: SavedBattle | null;
  view: BattleView | null;
}) => {
  switch (view?.stage) {
    case undefined: {
      return (
        <EmptyState
          description="Open a fort battle in the game, or the results of a past one, and it shows up here."
          icon={FlagIcon}
          title="No fort battle open"
        />
      );
    }
    case "open": {
      return <OpenView view={view} />;
    }
    case "waiting": {
      return <WaitingView map={map} ownId={ownId} view={view} />;
    }
    case "connecting": {
      return (
        <EmptyState
          description="The players show up once the game is connected to the battle."
          icon={FlagIcon}
          title="The battle has started"
        />
      );
    }
    case "live": {
      return (
        <>
          {view.savedId === null ? (
            <p className="text-destructive text-xs" role="alert">
              Western can&apos;t save this battle, so you only see its latest
              round. Check that your disk isn&apos;t full.
            </p>
          ) : null}
          {view.savedId === undefined ? <RecordingOff /> : null}
          <LiveView
            map={map}
            nextRoundAt={view.battle.nextRoundAt}
            ownId={ownId}
            // Only the latest round until the others have loaded.
            replay={recorded?.replay ?? toReplay(view.battle)}
          />
        </>
      );
    }
    case "results": {
      return (
        <ResultsView
          map={map}
          ownId={ownId}
          replay={recorded?.replay ?? null}
          results={view.results}
        />
      );
    }
    default: {
      // A new stage fails type-checking here until it has a case.
      const unhandled: never = view;
      throw new Error(`Unhandled stage: ${JSON.stringify(unhandled)}`);
    }
  }
};
