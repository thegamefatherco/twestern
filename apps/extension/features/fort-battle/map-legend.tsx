import { cn } from "@western/ui/lib/utils";
import type { ReactNode } from "react";

import { SIDE_NAMES } from "./battle-parts.tsx";
import type { BattleSide } from "./battle.ts";
import { MOVE_DASHES, PLAN_DASHES } from "./map-layers.tsx";
import { CELL_SIZE, Marker, SIDE_CLASSES } from "./map-marker.tsx";
import { ROLE_ICONS, ROLE_NAMES } from "./role-icon.tsx";
import { PLAYER_ROLES } from "./roles.ts";
import type { PlayerRole } from "./roles.ts";

const LegendItem = ({
  children,
  idPrefix,
  isOwn = false,
  side,
}: {
  children: ReactNode;
  idPrefix: string;
  isOwn?: boolean;
  side: BattleSide;
}) => (
  <li className="flex items-center gap-1.5">
    <svg
      aria-hidden
      className="size-4"
      viewBox={`0 0 ${CELL_SIZE} ${CELL_SIZE}`}
    >
      <Marker
        idPrefix={idPrefix}
        isOwn={isOwn}
        player={{ health: 1, maxHealth: 1, side }}
      />
    </svg>
    {children}
  </li>
);

const RoleItem = ({ role }: { role: PlayerRole }) => {
  const Icon = ROLE_ICONS[role];
  return (
    <li className="hidden items-center gap-1.5 @min-[30rem]/map:flex">
      <Icon aria-hidden className="text-foreground size-3.5" weight="fill" />
      {ROLE_NAMES[role]}
    </li>
  );
};

const LineItem = ({
  children,
  className,
  dashes,
}: {
  children: ReactNode;
  className: string;
  dashes: string;
}) => (
  <li className="flex items-center gap-1.5">
    <svg
      aria-hidden
      className={cn("size-4", className)}
      viewBox={`0 0 ${CELL_SIZE} ${CELL_SIZE}`}
    >
      <line
        className="stroke-current stroke-2"
        strokeDasharray={dashes}
        strokeLinecap="round"
        x1={2}
        x2={CELL_SIZE - 2}
        y1={CELL_SIZE / 2}
        y2={CELL_SIZE / 2}
      />
    </svg>
    {children}
  </li>
);

/** What the markers mean. */
export const Legend = ({
  hasRoles,
  hasTeamMoves,
  idPrefix,
  ownSide,
  sides,
}: {
  hasRoles: boolean;
  hasTeamMoves: boolean;
  idPrefix: string;
  /** `null` when the user isn't on the grid. */
  ownSide: BattleSide | null;
  sides: readonly BattleSide[];
}) => (
  <ul className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-xs">
    {sides.map((side) => (
      <LegendItem idPrefix={idPrefix} key={side} side={side}>
        {SIDE_NAMES[side]}
      </LegendItem>
    ))}
    {ownSide === null ? null : (
      <LegendItem idPrefix={idPrefix} isOwn side={ownSide}>
        You
      </LegendItem>
    )}
    {hasRoles
      ? PLAYER_ROLES.map((role) => <RoleItem key={role} role={role} />)
      : null}
    {hasTeamMoves ? (
      <>
        <LineItem
          className={ownSide === null ? "" : SIDE_CLASSES[ownSide]}
          dashes={MOVE_DASHES}
        >
          Next move
        </LineItem>
        <LineItem className="text-foreground" dashes={PLAN_DASHES}>
          Leader&apos;s plan
        </LineItem>
      </>
    ) : null}
    <li>The fuller a marker, the more health</li>
  </ul>
);
