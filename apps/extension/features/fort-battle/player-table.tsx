import { DataTable } from "@western/ui/components/data-table/data-table";
import { DataTableColumnHeader } from "@western/ui/components/data-table/data-table-column-header";
import { DataTableToolbar } from "@western/ui/components/data-table/data-table-toolbar";
import { useDataTable } from "@western/ui/hooks/use-data-table";
import type { UseDataTableProps } from "@western/ui/hooks/use-data-table";
import type { DataTableColumnMeta } from "@western/ui/lib/data-table-types";
import { formatNumber } from "@western/ui/lib/text";
import { cn } from "@western/ui/lib/utils";
import { useMemo } from "react";
import type { ReactNode } from "react";

import { WarningSign } from "./battle-parts.tsx";
import type { PlayerWarning } from "./summary.ts";

const NAME_COLUMN_ID = "name";
const NAME_COLUMN_WIDTH = 150;
const NO_VALUE = "–";
const NO_WARNINGS: readonly PlayerWarning[] = [];

export interface PlayerColumn<T> {
  /** Adds a filter for the column above the table. */
  filter?: Pick<DataTableColumnMeta, "options" | "placeholder" | "variant">;
  id: string;
  label: string;
  /** Shown instead of the value, which the column still sorts by. */
  render?: (player: T) => ReactNode;
  /** `null` is shown as a dash, and sorted last. */
  value: (player: T) => number | string | null;
  /** Pixels; wider when there is room. */
  width: number;
}

interface PlayerRow {
  id: number;
  name: string;
}

type ColumnDef<T extends PlayerRow> = UseDataTableProps<T>["columns"][number];

interface PlayerTableProps<T extends PlayerRow> {
  /** The columns after the name. Keep the same array between renders. */
  columns: readonly PlayerColumn<T>[];
  /** Rows of players who are out of the battle. */
  isFaded?: (player: T) => boolean;
  label: string;
  players: readonly T[];
  /** Why a player gets a warning sign. Keep the same function between renders. */
  warningsOf?: (player: T) => readonly PlayerWarning[];
}

const showValue = (value: number | string | null): string => {
  if (value === null) {
    return NO_VALUE;
  }
  return typeof value === "number" ? formatNumber(value) : value;
};

const toColumnDef = <T extends PlayerRow>(
  { filter, id, label, render, value, width }: PlayerColumn<T>,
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
  header: ({ column }) => <DataTableColumnHeader column={column} />,
  id,
  meta: { label, ...filter },
  size: width,
  // "Player 9" comes before "Player 10".
  sortFn: "alphanumeric",
  sortUndefined: "last",
});

/** Players in rows, to sort, search and filter. All of them are on one page. */
export const PlayerTable = <T extends PlayerRow>({
  columns,
  isFaded,
  label,
  players,
  warningsOf,
}: PlayerTableProps<T>) => {
  const columnDefs = useMemo(() => {
    const nameColumn: PlayerColumn<T> = {
      filter: { placeholder: "Search by name", variant: "text" },
      id: NAME_COLUMN_ID,
      label: "Name",
      render: (player) => (
        <span className="flex items-center gap-1.5" title={player.name}>
          <span className="truncate">{player.name}</span>
          <WarningSign warnings={warningsOf?.(player) ?? NO_WARNINGS} />
        </span>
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
      // Players can still join, so there is no number that always fits all of them.
      pagination: { pageIndex: 0, pageSize: Number.MAX_SAFE_INTEGER },
      sorting: [{ desc: false, id: NAME_COLUMN_ID }],
    },
  });

  return (
    <DataTable aria-label={label} hasPagination={false} table={table}>
      <DataTableToolbar
        // Its filters ask for more room than the side panel has, which pushes "View" down a line.
        className="[&>div:first-child]:min-w-0"
        table={table}
      />
    </DataTable>
  );
};
