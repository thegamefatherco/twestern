/** The columns of the tables, and what the details of a player show of them. */
import { DataTableColumnHeader } from "@western/ui/components/data-table/data-table-column-header";
import type { UseDataTableProps } from "@western/ui/hooks/use-data-table";
import type { DataTableColumnMeta } from "@western/ui/lib/data-table-types";
import { formatNumber } from "@western/ui/lib/text";
import { cn } from "@western/ui/lib/utils";
import type { ReactNode } from "react";

import { ShortNumber } from "./battle-parts.tsx";

const NO_VALUE = "–";

type CellValue = number | string | null;

export interface TableColumn<T> {
  /** Adds a filter for the column above the table. */
  filter?: Pick<
    DataTableColumnMeta,
    "isSecondary" | "options" | "placeholder" | "unit" | "variant"
  >;
  /** In front of the label. */
  icon?: ReactNode;
  id: string;
  /** Left out until the user picks it. It can be filtered and sorted by all the same. */
  isHidden?: boolean;
  label: string;
  /** Shown instead of the value, which the column still sorts by. `null` for the value itself. */
  render?: (row: T) => ReactNode;
  /** For the heading, when the label is too long for it. */
  shortLabel?: string;
  /** `null` is shown as a dash, and sorted last. */
  value: (row: T) => CellValue;
  /** Pixels; wider when there is room. */
  width: number;
}

/** The lines of a player's details, in this order. */
export const DETAIL_GROUPS = [
  "health",
  "damage",
  "shots",
  "role",
  "player",
] as const;

export type DetailGroup = (typeof DETAIL_GROUPS)[number];

export interface PlayerColumn<T> extends TableColumn<T> {
  /** For the details next to the map, where there is more room than in a cell. */
  detail?: (player: T) => ReactNode;
  /** The line of the details it is in. Left out when their heading has it already. */
  group?: DetailGroup;
}

/** A filter by the lowest and the highest value, behind "More filters". */
export const RANGE_FILTER = { isSecondary: true, variant: "number" } as const;

/** A column's value, for where it has nothing of its own to show. */
export const showValue = (value: CellValue): ReactNode => {
  if (value === null) {
    return NO_VALUE;
  }
  return typeof value === "number" ? <ShortNumber value={value} /> : value;
};

/** All digits of it, for the details. */
export const showExactValue = (value: CellValue): ReactNode => {
  if (value === null) {
    return NO_VALUE;
  }
  return typeof value === "number" ? formatNumber(value) : value;
};

type ColumnDef<T extends object> = UseDataTableProps<T>["columns"][number];

export const toColumnDef = <T extends object>(
  {
    filter,
    icon,
    id,
    label,
    render,
    shortLabel = label,
    value,
    width,
  }: TableColumn<T>,
  /** Rows that step back. */
  isFaded?: (row: T) => boolean
): ColumnDef<T> => ({
  // The table only knows how to keep `undefined` last.
  accessorFn: (row) => value(row) ?? undefined,
  cell: ({ row: { original: row } }) => (
    <div
      className={cn(
        "truncate tabular-nums",
        isFaded?.(row) && "text-muted-foreground"
      )}
    >
      {render?.(row) ?? showValue(value(row))}
    </div>
  ),
  enableColumnFilter: filter !== undefined,
  header: ({ column }) => (
    // The arrows only show up once the table is sorted by the column, to keep it narrow.
    <DataTableColumnHeader
      className="-ms-1 h-7 max-w-[calc(100%+(--spacing(1)))] gap-0.5 px-1 [&_.lucide-chevrons-up-down]:hidden [&_svg]:size-3.5"
      column={column}
    >
      <span className="flex items-center gap-1">
        {icon}
        <span className="truncate">{shortLabel}</span>
      </span>
    </DataTableColumnHeader>
  ),
  id,
  meta: { label, ...filter },
  size: width,
  // "Player 9" comes before "Player 10".
  sortFn: "alphanumeric",
  sortUndefined: "last",
});
