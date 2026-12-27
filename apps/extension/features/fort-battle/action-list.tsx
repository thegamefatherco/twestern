import { SneakerMoveIcon } from "@phosphor-icons/react";
import { cn } from "@western/ui/lib/utils";
import { CrosshairIcon } from "lucide-react";
import { memo, useEffect, useMemo } from "react";

import type { FortMap } from "./battle.ts";
import { actionsAbout } from "./round-actions.ts";
import type { RoundAction } from "./round-actions.ts";
import { actionText } from "./round-text.ts";

/** What happened in the round, in order. Pointing at a line shows it on the map. */
export const ActionList = memo(
  ({
    actions,
    map,
    names,
    onPoint,
    playerId,
  }: {
    /** Everyone's. Keep the same array between renders, and the same names. */
    actions: readonly RoundAction[];
    map: FortMap;
    names: ReadonlyMap<number, string>;
    /** Called with the action that is pointed at, and with `null` after. */
    onPoint: (action: RoundAction | null) => void;
    /** Only what is about this player; `null` for everything. */
    playerId: number | null;
  }) => {
    const shown = useMemo(
      () => (playerId === null ? actions : actionsAbout(actions, playerId)),
      [actions, playerId]
    );

    // The pointer doesn't leave a line that goes away under it, such as when the round changes.
    useEffect(
      () => () => {
        onPoint(null);
      },
      [onPoint, shown]
    );

    return shown.length === 0 ? null : (
      <ol
        className="list-decimal tabular-nums"
        onPointerLeave={() => {
          onPoint(null);
        }}
      >
        {shown.map((action, index) => (
          <li
            className="hover:bg-muted px-1 py-0.5"
            // oxlint-disable-next-line react/no-array-index-key -- An action is its place in the round.
            key={index}
            onPointerEnter={() => {
              onPoint(action);
            }}
          >
            <ActionIcon action={action} className="mr-1 inline" />
            {actionText(action, { map, names, playerId })}
          </li>
        ))}
      </ol>
    );
  }
);
ActionList.displayName = "ActionList";

const ActionIcon = ({
  action,
  className,
}: {
  action: RoundAction;
  className: string;
}) => {
  if (action.type === "move") {
    return <SneakerMoveIcon className={cn("size-3", className)} />;
  }

  return <CrosshairIcon className={cn("size-3", className)} />;
};
