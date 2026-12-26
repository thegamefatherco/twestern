import { SIDE_NAMES, WarningSign } from "./battle-parts.tsx";
import { SIDE_COLUMN } from "./fighter-columns.tsx";
import { ClassIcon } from "./game-icon.tsx";
import type { MapPlayer } from "./map-layout.ts";
import { showValue } from "./player-table.tsx";
import type { PlayerColumn } from "./player-table.tsx";
import type { PlayerWarning } from "./summary.ts";

/** One player with everything the table has about them, at a glance. */
export const PlayerDetails = <T extends MapPlayer>({
  columns,
  isOwn,
  player,
  roundText,
  sector,
  warnings,
}: {
  /** The table's own, so that the two always tell the same. */
  columns: readonly PlayerColumn<T>[];
  isOwn: boolean;
  player: T;
  /** What the player did in the round; empty for nothing. */
  roundText: string;
  sector: string | undefined;
  warnings: readonly PlayerWarning[];
}) => {
  const place = [
    SIDE_NAMES[player.side],
    ...(sector === undefined ? [] : [sector]),
    // The game stops telling once someone passed out.
    ...(player.isOnline === false && player.health > 0 ? ["Offline"] : []),
  ];
  return (
    <div className="flex flex-col gap-1.5">
      <p className="flex min-w-0 items-center gap-1">
        <ClassIcon characterClass={player.characterClass} isDecorative />
        <span className="truncate font-medium" title={player.name}>
          {player.name}
          {isOwn ? " (you)" : null}
        </span>
        <WarningSign warnings={warnings} />
        <span className="text-muted-foreground shrink-0">
          {place.join(" · ")}
        </span>
      </p>
      <dl className="grid grid-cols-[repeat(auto-fill,minmax(6.25rem,1fr))] gap-x-3 gap-y-1">
        {columns
          // The side is in the line above.
          .filter(({ id }) => id !== SIDE_COLUMN.id)
          .map(({ detail, icon, id, label, render, value }) => (
            <div className="min-w-0" key={id}>
              <dt className="text-muted-foreground flex items-center gap-1 [&_img]:size-3.5 [&_svg]:size-3.5 [&_svg]:shrink-0">
                {icon}
                <span className="truncate" title={label}>
                  {label}
                </span>
              </dt>
              <dd className="truncate font-medium tabular-nums">
                {(detail ?? render)?.(player) ?? showValue(value(player))}
              </dd>
            </div>
          ))}
      </dl>
      {roundText === "" ? null : <p>{roundText}</p>}
    </div>
  );
};
