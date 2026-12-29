import { capitalize } from "@western/ui/lib/text";
import { cn } from "@western/ui/lib/utils";
import type { ReactNode } from "react";

import { SIDE_NAMES, WarningSign } from "./battle-parts.tsx";
import { ClassIcon } from "./game-icon.tsx";
import type { MapPlayer } from "./map-layout.ts";
import { SIDE_CLASSES } from "./map-marker.tsx";
import { RoleLabel } from "./role-icon.tsx";
import type { PlayerWarning } from "./summary.ts";
import { DETAIL_GROUPS, showExactValue } from "./table-columns.tsx";
import type { DetailGroup, PlayerColumn } from "./table-columns.tsx";

const GROUP_NAMES: Readonly<Record<DetailGroup, string>> = {
  damage: "Damage",
  health: "Health",
  player: "Player",
  role: "Role",
  shots: "Shots",
};

/** Values that belong together, on one line. */
const DetailLine = <T extends MapPlayer>({
  columns,
  group,
  player,
}: {
  columns: readonly PlayerColumn<T>[];
  group: DetailGroup;
  player: T;
}) => (
  <div className="flex gap-2">
    <p className="w-14 shrink-0 font-medium">{GROUP_NAMES[group]}</p>
    <dl className="flex min-w-0 flex-wrap gap-x-4">
      {columns.map(({ detail, icon, id, label, render, value }) => (
        <div className="flex min-w-0 items-center gap-1" key={id}>
          <dt
            className={cn(
              "text-muted-foreground flex shrink-0 items-center gap-1 [&_img]:size-3.5 [&_svg]:size-3.5 [&_svg]:shrink-0",
              // Such as "Health" in the line with the same name.
              label === GROUP_NAMES[group] && "sr-only"
            )}
          >
            {icon}
            {label}
          </dt>
          <dd className="truncate font-medium tabular-nums">
            {(detail ?? render)?.(player) ?? showExactValue(value(player))}
          </dd>
        </div>
      ))}
    </dl>
  </div>
);

/** One player with everything the table has about them, at a glance. */
export const PlayerDetails = <T extends MapPlayer>({
  action,
  columns,
  isOwn,
  notes,
  player,
  sector,
  warnings,
}: {
  /** Goes at the end of the first line. */
  action?: ReactNode;
  /** The table's own, so that the two always tell the same. */
  columns: readonly PlayerColumn<T>[];
  isOwn: boolean;
  /** What else there is to say, one line each. */
  notes?: readonly string[];
  player: T;
  sector: string | undefined;
  warnings: readonly PlayerWarning[];
}) => {
  const about = [
    capitalize(player.characterClass),
    SIDE_NAMES[player.side],
    ...(sector === undefined ? [] : [sector]),
    // The game stops telling once someone passed out.
    ...(player.isOnline === false && player.health > 0 ? ["Offline"] : []),
  ];
  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-start justify-end gap-2">
        {/* In a narrow panel, the name keeps the first line to itself. */}
        <div className="flex min-h-6 min-w-0 flex-1 basis-40 flex-wrap items-center gap-x-1.5">
          <span className="flex min-w-0 items-center gap-1">
            <ClassIcon characterClass={player.characterClass} isDecorative />
            <span
              className={cn("truncate font-medium", SIDE_CLASSES[player.side])}
              title={player.name}
            >
              {player.name}
              {isOwn ? " (you)" : null}
            </span>
            <WarningSign warnings={warnings} />
          </span>
          <span className="text-muted-foreground">{about.join(" · ")}</span>
          {player.role ? <RoleLabel role={player.role} /> : null}
        </div>
        {action}
      </div>
      {notes?.map((note) => (
        <p className="font-medium" key={note}>
          {note}
        </p>
      ))}
      {DETAIL_GROUPS.map((group) => {
        const inGroup = columns.filter((column) => column.group === group);
        return inGroup.length === 0 ? null : (
          <DetailLine
            columns={inGroup}
            group={group}
            key={group}
            player={player}
          />
        );
      })}
    </div>
  );
};
