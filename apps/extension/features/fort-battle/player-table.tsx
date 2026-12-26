import { WifiSlashIcon } from "@phosphor-icons/react/WifiSlash";
import { DataTable } from "@western/ui/components/data-table/data-table";
import { DataTableColumnHeader } from "@western/ui/components/data-table/data-table-column-header";
import { DataTableToolbar } from "@western/ui/components/data-table/data-table-toolbar";
import { useDataTable } from "@western/ui/hooks/use-data-table";
import type { UseDataTableProps } from "@western/ui/hooks/use-data-table";
import type { DataTableColumnMeta } from "@western/ui/lib/data-table-types";
import { cn } from "@western/ui/lib/utils";
import { useCallback, useEffect, useMemo, useRef } from "react";
import type { ReactNode } from "react";

import { ShortNumber, WarningSign } from "./battle-parts.tsx";
import type { BattleSide } from "./battle.ts";
import { ClassIcon, SideIcon } from "./game-icon.tsx";
import type { PlayerWarning } from "./summary.ts";

const NAME_COLUMN_ID = "name";
const NAME_COLUMN_WIDTH = 132;
const NO_VALUE = "–";
const NO_WARNINGS: readonly PlayerWarning[] = [];
const NO_IDS: readonly number[] = [];

export interface PlayerColumn<T> {
  /** For the details next to the map, where there is more room than in a cell. */
  detail?: (player: T) => ReactNode;
  /** Adds a filter for the column above the table. */
  filter?: Pick<DataTableColumnMeta, "options" | "placeholder" | "variant">;
  /** Stands for the label where there is no room for words. */
  icon?: ReactNode;
  id: string;
  /** Left out until the user picks it. Its filter is there all the same. */
  isHidden?: boolean;
  label: string;
  /** Shown instead of the value, which the column still sorts by. `null` for the value itself. */
  render?: (player: T) => ReactNode;
  /** For the heading, when the label is too long for it. */
  shortLabel?: string;
  /** `null` is shown as a dash, and sorted last. */
  value: (player: T) => number | string | null;
  /** Pixels; wider when there is room. */
  width: number;
}

interface PlayerRow {
  characterClass?: string;
  id: number;
  /** Only known during a battle. */
  isOnline?: boolean;
  name: string;
  /** Colors the row. Left out when everyone is on the same side. */
  side?: BattleSide;
}

type ColumnDef<T extends PlayerRow> = UseDataTableProps<T>["columns"][number];

interface PlayerTableProps<T extends PlayerRow> {
  /** The columns after the name. Keep the same array between renders. */
  columns: readonly PlayerColumn<T>[];
  /** The players pointed at elsewhere. Keep the same array between renders. */
  highlightedIds?: readonly number[];
  /** Rows of players who are out of the battle. */
  isFaded?: (player: T) => boolean;
  label: string;
  /** Called with the player whose row is pointed at, and with `null` after. */
  onPoint?: (playerId: number | null) => void;
  /** The player picked elsewhere, whose row is scrolled to. */
  pickedId?: number | null;
  players: readonly T[];
  /** The column with the highest value first; by name when left out. */
  sortedBy?: string;
  /** Why a player gets a warning sign. Keep the same function between renders. */
  warningsOf?: (player: T) => readonly PlayerWarning[];
}

/** A column's value, for where it has nothing of its own to show. */
export const showValue = (value: number | string | null): ReactNode => {
  if (value === null) {
    return NO_VALUE;
  }
  return typeof value === "number" ? <ShortNumber value={value} /> : value;
};

/** The icon, with the words next to it once the table is wide enough. */
const Heading = ({
  icon,
  label,
  shortLabel = label,
}: Pick<PlayerColumn<never>, "icon" | "label" | "shortLabel">) =>
  icon === undefined ? (
    shortLabel
  ) : (
    <span className="flex items-center gap-1">
      {icon}
      <span className="hidden truncate @min-[75rem]/table:inline">
        {shortLabel}
      </span>
    </span>
  );

const toColumnDef = <T extends PlayerRow>(
  {
    filter,
    icon,
    id,
    label,
    render,
    shortLabel,
    value,
    width,
  }: PlayerColumn<T>,
  isFaded: PlayerTableProps<T>["isFaded"]
): ColumnDef<T> => ({
  // The table only knows how to keep `undefined` last.
  accessorFn: (player) => value(player) ?? undefined,
  cell: ({ row: { original: player } }) => (
    <div
      className={cn(
        "truncate tabular-nums",
        isFaded?.(player) && "text-muted-foreground"
      )}
    >
      {render?.(player) ?? showValue(value(player))}
    </div>
  ),
  enableColumnFilter: filter !== undefined,
  header: ({ column }) => (
    // The arrows only show up once the table is sorted by the column, to keep it narrow.
    <DataTableColumnHeader
      className="-ms-1 h-7 max-w-[calc(100%+(--spacing(1)))] gap-0.5 px-1 [&_.lucide-chevrons-up-down]:hidden [&_svg]:size-3.5"
      column={column}
    >
      <Heading icon={icon} label={label} shortLabel={shortLabel} />
    </DataTableColumnHeader>
  ),
  id,
  meta: { label, ...filter },
  size: width,
  // "Player 9" comes before "Player 10".
  sortFn: "alphanumeric",
  sortUndefined: "last",
});

const PlayerName = ({
  isOffline,
  player: { characterClass, name, side },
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

/**
 * Only when the table scrolls by itself, which is when the map stays in sight next to it. In a
 * narrow panel, going to the row would push the map away.
 */
const scrollToPlayer = (container: HTMLElement, playerId: number): void => {
  const row = container.querySelector(`[data-player-id="${playerId}"]`);
  const frame = row?.closest('[data-slot="data-table-frame"]');
  if (row && frame && frame.scrollHeight > frame.clientHeight) {
    row.scrollIntoView({ block: "nearest" });
  }
};

/** Players in rows, to sort, search and filter. All of them are on one page. */
export const PlayerTable = <T extends PlayerRow>({
  columns,
  highlightedIds = NO_IDS,
  isFaded,
  label,
  onPoint,
  pickedId = null,
  players,
  sortedBy,
  warningsOf,
}: PlayerTableProps<T>) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const columnDefs = useMemo(() => {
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
    return [
      { ...toColumnDef(nameColumn, isFaded), enableHiding: false },
      ...columns.map((column) => toColumnDef(column, isFaded)),
    ];
  }, [columns, isFaded, warningsOf]);

  const { table } = useDataTable({
    columns: columnDefs,
    data: players,
    getRowId: ({ id }) => String(id),
    initialState: {
      // Stays in sight when a narrow table is scrolled sideways.
      columnPinning: { end: [], start: [NAME_COLUMN_ID] },
      columnVisibility: Object.fromEntries(
        columns.filter(({ isHidden }) => isHidden).map(({ id }) => [id, false])
      ),
      // Players can still join, so there is no number that always fits all of them.
      pagination: { pageIndex: 0, pageSize: Number.MAX_SAFE_INTEGER },
      sorting: [
        sortedBy === undefined
          ? { desc: false, id: NAME_COLUMN_ID }
          : { desc: true, id: sortedBy },
      ],
    },
  });

  // As the table's selection, because each row follows that by itself: the others don't render again.
  useEffect(() => {
    table.setRowSelection(
      Object.fromEntries(highlightedIds.map((id) => [String(id), true]))
    );
  }, [highlightedIds, table]);

  useEffect(() => {
    if (pickedId !== null && containerRef.current !== null) {
      scrollToPlayer(containerRef.current, pickedId);
    }
  }, [pickedId]);

  const getRowProps = useCallback(
    ({ id, side }: T) => ({
      "data-player-id": String(id),
      "data-side": side,
      onPointerEnter: () => {
        onPoint?.(id);
      },
      onPointerLeave: () => {
        onPoint?.(null);
      },
    }),
    [onPoint]
  );

  return (
    <div className="@container/table min-w-0" ref={containerRef}>
      <DataTable
        aria-label={label}
        className="@min-[64rem]/battle:max-h-[calc(100dvh-6rem)] [&_tbody_:is(td,th)]:px-1.5 [&_tbody_:is(td,th)]:py-1 [&_thead_th]:h-8 [&_thead_th]:px-1.5"
        getRowProps={getRowProps}
        hasPagination={false}
        stickyHeader
        table={table}
      >
        <DataTableToolbar
          // Its filters ask for more room than the side panel has, which pushes "View" down a line.
          className="[&>div:first-child]:min-w-0"
          table={table}
        />
      </DataTable>
    </div>
  );
};
