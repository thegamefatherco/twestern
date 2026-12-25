import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@western/ui/components/empty";
import { Flag } from "lucide-react";

import { LiveView } from "./live-view.tsx";
import { ResultsView } from "./results-view.tsx";
import type { BattleView } from "./state.ts";
import { OpenView, WaitingView } from "./waiting-view.tsx";

const Notice = ({ text, title }: { text: string; title: string }) => (
  <Empty>
    <EmptyHeader>
      <EmptyMedia variant="icon">
        <Flag aria-hidden />
      </EmptyMedia>
      <EmptyTitle>{title}</EmptyTitle>
      <EmptyDescription>{text}</EmptyDescription>
    </EmptyHeader>
  </Empty>
);

/** The fort battle in front in the game, at whichever stage it is. */
export const Overview = ({ view }: { view: BattleView | null }) => {
  switch (view?.stage) {
    case undefined: {
      return (
        <Notice
          text="Open a fort battle in the game, or the results of a past one, and it shows up here."
          title="No fort battle open"
        />
      );
    }
    case "open": {
      return <OpenView view={view} />;
    }
    case "waiting": {
      return <WaitingView view={view} />;
    }
    case "connecting": {
      return (
        <Notice
          text="The players show up once the game is connected to the battle."
          title="The battle has started"
        />
      );
    }
    case "live": {
      return <LiveView battle={view.battle} />;
    }
    case "results": {
      return <ResultsView results={view.results} />;
    }
    default: {
      // A new stage fails type-checking here until it has a case.
      const unhandled: never = view;
      throw new Error(`Unhandled stage: ${JSON.stringify(unhandled)}`);
    }
  }
};
