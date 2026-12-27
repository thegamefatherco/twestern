import { WifiSlashIcon } from "@phosphor-icons/react/WifiSlash";
import { memo, useCallback, useMemo } from "react";

import { WarningSign } from "./battle-parts.tsx";
import { BattleTable } from "./battle-table.tsx";
import type { BattleSide } from "./battle.ts";
import { ClassIcon, SideIcon } from "./game-icon.tsx";
import { RoleIcon } from "./role-icon.tsx";
import type { PlayerRole } from "./roles.ts";
import type { PlayerWarning } from "./summary.ts";
import type { PlayerColumn } from "./table-columns.tsx";

const NAME_COLUMN_ID = "name";
const NAME_COLUMN_WIDTH = 150;
/** Pixels: a line of text above the bar of the health. */
const ROW_HEIGHT = 31;
const NO_WARNINGS: readonly PlayerWarning[] = [];
const NO_IDS: readonly number[] = [];

interface PlayerRow {
  characterClass?: string;
  id: number;
  /** Only known during a battle. */
  isOnline?: boolean;
  name: string;
  /** What they stand out as; left out before a battle. */
  role?: PlayerRole | null;
  /** Colors the row. Left out when everyone is on the same side. */
  side?: BattleSide;
}

interface PlayerTableProps<T extends PlayerRow> {
  /** The columns after the name. Keep the same array between renders. */
  columns: readonly PlayerColumn<T>[];
  /** The players pointed at elsewhere. Keep the same array between renders. */
  highlightedIds?: readonly number[];
  /** Rows of players who are out of the battle. Keep the same function between renders. */
  isFaded?: (player: T) => boolean;
  label: string;
  /** Called with the player whose row is clicked. Keep the same function between renders. */
  onPick: (playerId: number) => void;
  /** Called with the player whose row is pointed at, and with `null` after. */
  onPoint: (playerId: number | null) => void;
  /** The picked player, whose row is scrolled to. */
  pickedId: number | null;
  players: readonly T[];
  /** The column with the highest value first; by name when left out. */
  sortedBy?: string;
  /** Why a player gets a warning sign. Keep the same function between renders. */
  warningsOf?: (player: T) => readonly PlayerWarning[];
}

const PlayerName = ({
  isOffline,
  player: { characterClass, name, role, side },
  warnings,
}: {
  isOffline: boolean;
  player: PlayerRow;
  warnings: readonly PlayerWarning[];
}) => (
  <span className="flex items-center gap-1">
    {side === undefined ? null : <SideIcon side={side} />}
    {characterClass === undefined ? null : (
      <ClassIcon characterClass={characterClass} />
    )}
    <span className="truncate" title={name}>
      {name}
    </span>
    {role ? <RoleIcon className="text-muted-foreground" role={role} /> : null}
    {isOffline ? (
      <span
        aria-label="Offline"
        className="text-muted-foreground shrink-0"
        role="img"
        title="Offline"
      >
        <WifiSlashIcon aria-hidden className="size-3.5" weight="bold" />
      </span>
    ) : null}
    <WarningSign warnings={warnings} />
  </span>
);

const rowIdOf = ({ id }: PlayerRow): string => String(id);

const AnyPlayerTable = <T extends PlayerRow>({
  columns,
  highlightedIds = NO_IDS,
  isFaded,
  label,
  onPick,
  onPoint,
  pickedId,
  players,
  sortedBy,
  warningsOf,
}: PlayerTableProps<T>) => {
  const allColumns = useMemo((): [PlayerColumn<T>, ...PlayerColumn<T>[]] => {
    const nameColumn: PlayerColumn<T> = {
      filter: { placeholder: "Search by name", variant: "text" },
      id: NAME_COLUMN_ID,
      label: "Name",
      render: (player) => (
        <PlayerName
          // The game stops telling once someone passed out.
          isOffline={player.isOnline === false && !isFaded?.(player)}
          player={player}
          warnings={warningsOf?.(player) ?? NO_WARNINGS}
        />
      ),
      value: ({ name }) => name,
      width: NAME_COLUMN_WIDTH,
    };
    return [nameColumn, ...columns];
  }, [columns, isFaded, warningsOf]);
  const selectedIds = useMemo(
    () => highlightedIds.map(String),
    [highlightedIds]
  );

  const getRowProps = useCallback(
    ({ id, side }: T) => ({
      className: "cursor-pointer",
      "data-player-id": String(id),
      "data-side": side,
      onClick: () => {
        onPick(id);
      },
      onPointerEnter: () => {
        onPoint(id);
      },
      onPointerLeave: () => {
        onPoint(null);
      },
    }),
    [onPick, onPoint]
  );

  return (
    <div className="@container/table flex min-h-0 min-w-0 flex-col">
      <BattleTable
        // Next to the map it gets the height that is left; below it, some of the page stays in sight.
        className="max-h-[80dvh] group-data-[layout=wide]/layout:max-h-none"
        columns={allColumns}
        estimatedRowHeight={ROW_HEIGHT}
        getRowId={rowIdOf}
        getRowProps={getRowProps}
        hasSortMenu
        initialSort={
          sortedBy === undefined
            ? { desc: false, id: NAME_COLUMN_ID }
            : { desc: true, id: sortedBy }
        }
        isFaded={isFaded}
        label={label}
        rows={players}
        scrollToRowId={pickedId === null ? null : String(pickedId)}
        selectedIds={selectedIds}
      />
    </div>
  );
};

/** The players of a battle, to sort, search and filter. */
export const PlayerTable = memo(AnyPlayerTable) as typeof AnyPlayerTable;
