import { DataTable } from "@western/ui/components/data-table/data-table";
import { DataTableToolbar } from "@western/ui/components/data-table/data-table-toolbar";
import { useDataTable } from "@western/ui/hooks/use-data-table";
import { cn } from "@western/ui/lib/utils";
import { useEffect, useMemo } from "react";
import type { ComponentProps } from "react";

import { toColumnDef } from "./table-columns.tsx";
import type { TableColumn } from "./table-columns.tsx";
import { TableSort } from "./table-sort.tsx";

/**
 * Rows to sort, search and filter, without pages. Only those in sight are drawn, so limit the height
 * with `className`. The first column always stays in sight.
 */
export const BattleTable = <T extends object>({
  className,
  columns,
  estimatedRowHeight,
  getRowId,
  getRowProps,
  hasSortMenu = false,
  initialSort,
  isFaded,
  label,
  rows,
  scrollToRowId,
  selectedIds,
}: {
  className?: string;
  /** At least one. Keep the same array between renders. */
  columns: readonly [TableColumn<T>, ...TableColumn<T>[]];
  /** Pixels. The rows are measured once they are there. */
  estimatedRowHeight: number;
  getRowId: (row: T) => string;
  /** Keep the same function between renders. */
  getRowProps: ComponentProps<typeof DataTable<T>>["getRowProps"];
  /** For tables with hidden columns to sort by. */
  hasSortMenu?: boolean;
  initialSort: { desc: boolean; id: string };
  /** Keep the same function between renders. */
  isFaded?: (row: T) => boolean;
  label: string;
  rows: readonly T[];
  /** The row to bring into sight when it changes. */
  scrollToRowId?: string | null;
  /** The rows to point out. Keep the same array between renders. */
  selectedIds?: readonly string[];
}) => {
  const columnDefs = useMemo(
    () =>
      columns.map((column, index) => ({
        ...toColumnDef(column, isFaded),
        enableHiding: index > 0,
      })),
    [columns, isFaded]
  );
  const { table } = useDataTable({
    columns: columnDefs,
    data: rows,
    getRowId,
    initialState: {
      // Stays in sight when a narrow table is scrolled sideways.
      columnPinning: { end: [], start: [columns[0].id] },
      columnVisibility: Object.fromEntries(
        columns.filter(({ isHidden }) => isHidden).map(({ id }) => [id, false])
      ),
      // There is no number of rows that always fits all of them.
      pagination: { pageIndex: 0, pageSize: Number.MAX_SAFE_INTEGER },
      sorting: [initialSort],
    },
  });

  // As the table's selection, because each row follows that by itself: the others don't render again.
  useEffect(() => {
    if (selectedIds !== undefined) {
      table.setRowSelection(
        Object.fromEntries(selectedIds.map((id) => [id, true]))
      );
    }
  }, [selectedIds, table]);

  return (
    <DataTable
      aria-label={label}
      className={cn(
        "min-h-0 overflow-hidden [&_tbody_:is(td,th)]:px-1.5 [&_tbody_:is(td,th)]:py-1 [&_thead_th]:h-8 [&_thead_th]:px-1.5",
        className
      )}
      estimatedRowHeight={estimatedRowHeight}
      getRowProps={getRowProps}
      hasPagination={false}
      scrollToRowId={scrollToRowId}
      stickyHeader
      table={table}
    >
      <DataTableToolbar
        // Its filters ask for more room than the side panel has, which pushes "View" down a line.
        // With less than this, they get a line for themselves.
        className="shrink-0 [&>div:first-child]:min-w-0 [&>div:first-child]:basis-60"
        table={table}
      >
        {hasSortMenu ? <TableSort table={table} /> : null}
      </DataTableToolbar>
    </DataTable>
  );
};
