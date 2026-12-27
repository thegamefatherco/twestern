import { CrosshairIcon } from "@phosphor-icons/react/Crosshair";
import { ProhibitIcon } from "@phosphor-icons/react/Prohibit";
import { SmileyXEyesIcon } from "@phosphor-icons/react/SmileyXEyes";
import { SneakerMoveIcon } from "@phosphor-icons/react/SneakerMove";
import { VirtualList } from "@western/ui/components/virtual-list";
import { cn } from "@western/ui/lib/utils";
import { memo, useEffect, useMemo } from "react";
import type { ComponentType } from "react";

import type { FortMap } from "./battle.ts";
import { SIDE_CLASSES } from "./map-marker.tsx";
import { actionsAbout, shotKindOf } from "./round-actions.ts";
import type { ActionKind, RoundAction } from "./round-actions.ts";
import { actionParts } from "./round-text.ts";
import type { NamedPlayer, PlayerNames } from "./round-text.ts";

const ACTION_ICONS: Readonly<
  Record<ActionKind, ComponentType<{ className?: string }>>
> = {
  hit: CrosshairIcon,
  knockout: SmileyXEyesIcon,
  miss: ProhibitIcon,
  move: SneakerMoveIcon,
};

/** What came of an action. The same is said in words next to it. */
export const ActionIcon = ({
  className,
  kind,
}: {
  className?: string;
  kind: ActionKind;
}) => {
  const Icon = ACTION_ICONS[kind];
  return <Icon aria-hidden className={cn("size-3.5 shrink-0", className)} />;
};

/** A name in the color of the player's side. */
export const SideName = ({ player }: { player: NamedPlayer }) => (
  <span className={cn("font-medium", SIDE_CLASSES[player.side])}>
    {player.name}
  </span>
);

/** An action in words, with its icon. */
export const ActionText = ({
  action,
  map,
  names,
  playerId,
}: {
  action: RoundAction;
  map: FortMap;
  names: PlayerNames;
  /** Whose list it is for, which leaves out their name. */
  playerId: number;
}) => (
  <>
    <ActionIcon
      className="mr-1 inline align-text-bottom"
      kind={action.type === "move" ? "move" : shotKindOf(action)}
    />
    {actionParts(action, { map, names, playerId }).map((part, index) =>
      typeof part === "string" ? (
        part
      ) : (
        // oxlint-disable-next-line react/no-array-index-key -- The parts of a sentence never change places.
        <SideName key={index} player={part} />
      )
    )}
  </>
);

/** Pixels: one line of text. */
const LINE_HEIGHT = 20;
/** An action is its place in the round. */
const keyOf = (_action: RoundAction, index: number): number => index;

/** What happened to one player in the round, in order. Pointing at a line shows it on the map. */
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
    names: PlayerNames;
    /** Called with the action that is pointed at, and with `null` after. */
    onPoint: (action: RoundAction | null) => void;
    playerId: number;
  }) => {
    const shown = useMemo(
      () => actionsAbout(actions, playerId),
      [actions, playerId]
    );

    // The pointer doesn't leave a line that goes away under it, such as when the round changes.
    useEffect(
      () => () => {
        onPoint(null);
      },
      // oxlint-disable-next-line react/exhaustive-effect-dependencies -- Clears it when they change.
      [onPoint, shown]
    );

    return shown.length === 0 ? (
      <p className="text-muted-foreground border-t pt-1.5">
        Nothing happened to them in this round.
      </p>
    ) : (
      <VirtualList
        className="min-h-0 flex-1 border-t pt-1 tabular-nums"
        estimatedSize={LINE_HEIGHT}
        getItemProps={(action) => ({
          className: "hover:bg-muted px-1 py-0.5",
          onPointerEnter: () => {
            onPoint(action);
          },
        })}
        getKey={keyOf}
        items={shown}
        onPointerLeave={() => {
          onPoint(null);
        }}
        renderItem={(action) => (
          <ActionText
            action={action}
            map={map}
            names={names}
            playerId={playerId}
          />
        )}
      />
    );
  }
);
ActionList.displayName = "ActionList";
