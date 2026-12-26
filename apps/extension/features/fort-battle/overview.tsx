import { FlagIcon } from "@phosphor-icons/react/Flag";
import { EmptyState } from "@western/ui/components/empty-state";

import type { FortMap } from "./battle.ts";
import { LiveView } from "./live-view.tsx";
import { ResultsView } from "./results-view.tsx";
import type { BattleView } from "./state.ts";
import { OpenView, WaitingView } from "./waiting-view.tsx";

/** The fort battle in front in the game, at whichever stage it is. */
export const Overview = ({
  map,
  ownId,
  view,
}: {
  /** `null` until the game has it. */
  map: FortMap | null;
  /** The user's own player; `null` when unknown. */
  ownId: number | null;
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
        <LiveView
          map={map}
          nextRoundAt={view.nextRoundAt}
          ownId={ownId}
          replay={view.replay}
        />
      );
    }
    case "results": {
      return (
        <ResultsView
          map={map}
          ownId={ownId}
          replay={view.replay ?? null}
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
