/* oxlint-disable typescript/no-dynamic-delete -- Vendored: kept close to the original. */
"use client";

import { contains } from "@base-ui/utils/shadowDom";
import { FlexRender, Subscribe } from "@tanstack/react-table";
import type {
  Cell,
  Column,
  ColumnPinningPosition,
  Header,
  ReactTable,
  Row,
  RowData,
  TableState,
} from "@tanstack/react-table";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Button } from "@western/ui/components/button";
import { DataTablePagination } from "@western/ui/components/data-table/data-table-pagination";
import { ScrollArea } from "@western/ui/components/scroll-area";
import { Skeleton } from "@western/ui/components/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@western/ui/components/table";
import { useDirection } from "@western/ui/components/ui/direction";
import type { DataTableFeatures } from "@western/ui/lib/data-table-features";
import {
  focusDataTableFrame,
  getAriaSort,
  getColumnPinningStyle,
  getColumnSizingStyle,
  getDataTableErrorMessage,
  getResultStatusText,
  getVisibleSelectedRows,
  setDataTableFrame,
} from "@western/ui/lib/data-table-utils";
import { measureShown } from "@western/ui/lib/virtual";
import { cn } from "cn";
import * as React from "react";

const RESULT_STATUS_DELAY_MS = 500;
const VIRTUAL_OVERSCAN = 8;

type GetRowProps<TData> = (
  row: TData
) => React.ComponentProps<"tr"> & Record<`data-${string}`, string | undefined>;

interface DataTableProps<
  TData extends RowData,
> extends React.ComponentProps<"div"> {
  table: ReactTable<DataTableFeatures, TData, unknown>;
  actionBar?: React.ReactNode;
  /** Not in Dice UI: hides the page controls, for a table that shows all rows at once. */
  hasPagination?: boolean;
  /** Not in Dice UI: more props for each row, such as to color it. Keep the same function between renders. */
  getRowProps?: GetRowProps<TData>;
  /**
   * Not in Dice UI: about how high a row is, in pixels. With it, only the rows in sight are in the
   * page, so the table needs a limited height.
   */
  estimatedRowHeight?: number;
  /** Not in Dice UI: the row to bring into sight when it changes. Only with `estimatedRowHeight`. */
  scrollToRowId?: string | null;
  onEscapeKeyDown?: (event: KeyboardEvent) => void;
  stickyHeader?: boolean;
}

export function DataTable<TData extends RowData>({
  table,
  actionBar,
  hasPagination = true,
  getRowProps,
  estimatedRowHeight,
  scrollToRowId = null,
  onEscapeKeyDown,
  stickyHeader = false,
  children,
  className,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  ...props
}: DataTableProps<TData>) {
  const dir = useDirection();
  // State, not a ref: the rows are inside of it, and render before it is there.
  const [frame, setFrame] = React.useState<HTMLElement | null>(null);
  const frameRef = React.useCallback(
    (element: HTMLElement | null) => {
      setDataTableFrame(table, element);
      setFrame(element);
    },
    [table]
  );
  const status = table.options.status ?? "idle";
  const { onRetry } = table.options;
  const errorMessage =
    table.options.error === undefined
      ? null
      : getDataTableErrorMessage(table.options.error);

  function onRetryClick() {
    onRetry?.();
    focusDataTableFrame(table);
  }

  function onTableKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const { nativeEvent } = event;
    if (event.key !== "Escape" || nativeEvent.defaultPrevented) {
      return;
    }
    if (
      !(event.target instanceof Element) ||
      !contains(event.currentTarget, event.target)
    ) {
      return;
    }

    const selectedRowIds = getVisibleSelectedRows(table).map((row) => row.id);
    if (selectedRowIds.length === 0) {
      return;
    }

    onEscapeKeyDown?.(nativeEvent);
    if (nativeEvent.defaultPrevented) {
      return;
    }

    event.preventDefault();
    table.setRowSelection((prev) => {
      const next = { ...prev };
      for (const rowId of selectedRowIds) {
        delete next[rowId];
      }
      return next;
    });
  }

  return (
    <div
      data-slot="data-table"
      dir={dir}
      className={cn("flex w-full flex-col gap-2.5 overflow-auto", className)}
      {...props}
    >
      {children}
      {errorMessage === null ? null : (
        <DataTableErrorNotice
          message={errorMessage}
          isRetrying={status !== "error"}
          onRetry={onRetry ? onRetryClick : undefined}
        />
      )}
      {/* A plain scrolling element in Dice UI. */}
      <ScrollArea
        className="min-h-0 rounded-md border"
        orientation="both"
        viewportProps={{
          className: cn(
            "relative isolate [&>[data-slot=table-container]]:overflow-visible",
            stickyHeader &&
              "scroll-pt-10 [&:has(thead>tr:nth-child(2))]:scroll-pt-20 [&:has(thead>tr:nth-child(3))]:scroll-pt-30"
          ),
          onKeyDown: onTableKeyDown,
        }}
        viewportRef={frameRef}
      >
        <DataTableLayout
          table={table}
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          aria-busy={status === "loading" || status === "refreshing"}
          aria-rowcount={
            estimatedRowHeight === undefined
              ? undefined
              : table.getRowModel().rows.length + table.getHeaderGroups().length
          }
        >
          <DataTableHeader table={table} stickyHeader={stickyHeader} />
          <DataTableBody
            table={table}
            estimatedRowHeight={estimatedRowHeight}
            frame={frame}
            getRowProps={getRowProps}
            scrollToRowId={scrollToRowId}
          />
        </DataTableLayout>
      </ScrollArea>
      <DataTableResultStatus table={table} />
      <div role="alert" className="sr-only">
        {status === "error" ? errorMessage : null}
      </div>
      <div className="flex flex-col gap-2.5">
        {hasPagination ? <DataTablePagination table={table} /> : null}
        {actionBar ? (
          <DataTableActionBar table={table} actionBar={actionBar} />
        ) : null}
      </div>
    </div>
  );
}

interface DataTableLayoutProps<TData extends RowData> extends Pick<
  React.ComponentProps<"table">,
  "aria-label" | "aria-labelledby" | "aria-busy" | "aria-rowcount"
> {
  table: ReactTable<DataTableFeatures, TData, unknown>;
  children: React.ReactNode;
}

function DataTableLayout<TData extends RowData>({
  table,
  children,
  ...props
}: DataTableLayoutProps<TData>) {
  return (
    <table.Subscribe selector={selectLayoutState}>
      {() => (
        <Table
          className="table-fixed"
          style={getColumnSizingStyle(table)}
          {...props}
        >
          {children}
        </Table>
      )}
    </table.Subscribe>
  );
}

interface DataTableHeaderProps<TData extends RowData> {
  table: ReactTable<DataTableFeatures, TData, unknown>;
  stickyHeader: boolean;
}

function DataTableHeader<TData extends RowData>({
  table,
  stickyHeader,
}: DataTableHeaderProps<TData>) {
  return (
    <table.Subscribe selector={selectHeaderState}>
      {() => (
        <TableHeader
          className={cn(
            stickyHeader &&
              "sticky top-0 z-30 bg-background [&_th]:shadow-[inset_0_-1px_0_var(--border)] [&_tr]:border-b-0"
          )}
        >
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id} className="group/row">
              {headerGroup.headers.map((header) => (
                <DataTableHeadCell
                  key={header.id}
                  header={header}
                  pinned={header.column.getIsPinned()}
                />
              ))}
            </TableRow>
          ))}
        </TableHeader>
      )}
    </table.Subscribe>
  );
}

interface DataTableHeadCellProps<TData extends RowData> {
  header: Header<DataTableFeatures, TData>;
  pinned: ColumnPinningPosition;
}

function DataTableHeadCell<TData extends RowData>({
  header,
  pinned,
}: DataTableHeadCellProps<TData>) {
  return (
    <Subscribe
      source={header.column.table.atoms.sorting}
      selector={(sorting) => getAriaSort(sorting, header.column.id)}
    >
      {(ariaSort) => (
        <TableHead
          aria-sort={ariaSort}
          colSpan={header.colSpan}
          className={getCellClassName(pinned)}
          style={getColumnPinningStyle(header.column, pinned)}
        >
          {header.isPlaceholder ? null : <FlexRender header={header} />}
        </TableHead>
      )}
    </Subscribe>
  );
}

function getCellClassName(pinned: ColumnPinningPosition) {
  return pinned
    ? "overflow-hidden bg-background transition-colors group-hover/row:bg-[color-mix(in_srgb,var(--muted)_50%,var(--background))] group-has-aria-expanded/row:bg-[color-mix(in_srgb,var(--muted)_50%,var(--background))] group-data-[state=selected]/row:bg-muted"
    : "overflow-hidden";
}

interface DataTableBodyProps<TData extends RowData> {
  table: ReactTable<DataTableFeatures, TData, unknown>;
  estimatedRowHeight: number | undefined;
  frame: HTMLElement | null;
  getRowProps?: GetRowProps<TData>;
  scrollToRowId: string | null;
}

function DataTableBody<TData extends RowData>({
  table,
  estimatedRowHeight,
  frame,
  getRowProps,
  scrollToRowId,
}: DataTableBodyProps<TData>) {
  const { rows } = table.getRowModel();
  const leafColumns = table.getAllLeafColumns();
  const status = table.options.status ?? "idle";

  if (status === "loading") {
    return <DataTableSkeletonBody table={table} />;
  }

  const bodyClassName = cn(
    "transition-opacity",
    status === "refreshing" &&
      (table.options.isFetching !== false ||
        table.options.error !== undefined) &&
      "opacity-60 delay-200 starting:opacity-100"
  );

  if (!rows.length) {
    return (
      <Subscribe source={table.atoms.columnVisibility}>
        {() => (
          <TableBody className={bodyClassName}>
            <TableRow>
              <TableCell
                colSpan={table.getVisibleLeafColumns().length || 1}
                className="h-24 text-center"
              >
                {status === "error" ? "No rows loaded." : "No results."}
              </TableCell>
            </TableRow>
          </TableBody>
        )}
      </Subscribe>
    );
  }

  if (estimatedRowHeight !== undefined) {
    return (
      <DataTableVirtualBody
        className={cn(bodyClassName, status === "error" && "opacity-60")}
        estimatedRowHeight={estimatedRowHeight}
        frame={frame}
        getRowProps={getRowProps}
        headerRowCount={table.getHeaderGroups().length}
        leafColumns={leafColumns}
        rows={rows}
        scrollToRowId={scrollToRowId}
      />
    );
  }

  return (
    <TableBody
      className={cn(bodyClassName, status === "error" && "opacity-60")}
    >
      {rows.map((row) => (
        <DataTableRow
          key={row.id}
          row={row}
          leafColumns={leafColumns}
          getRowProps={getRowProps}
        />
      ))}
    </TableBody>
  );
}

interface DataTableVirtualBodyProps<TData extends RowData> {
  className: string;
  estimatedRowHeight: number;
  frame: HTMLElement | null;
  getRowProps?: GetRowProps<TData>;
  headerRowCount: number;
  leafColumns: Column<DataTableFeatures, TData>[];
  rows: Row<DataTableFeatures, TData>[];
  scrollToRowId: string | null;
}

/** Not in Dice UI: the rows in sight, with the height of all others above and below them. */
function DataTableVirtualBody<TData extends RowData>({
  className,
  estimatedRowHeight,
  frame,
  getRowProps,
  headerRowCount,
  leafColumns,
  rows,
  scrollToRowId,
}: DataTableVirtualBodyProps<TData>) {
  // The virtualizer stays the same object, which React Compiler would take for no change.
  "use no memo";
  const bodyRef = React.useRef<HTMLTableSectionElement>(null);
  const [headerHeight, setHeaderHeight] = React.useState(0);
  const getItemKey = React.useCallback(
    (index: number) => rows[index]?.id ?? index,
    [rows]
  );
  // oxlint-disable-next-line react/incompatible-library -- Handled by "use no memo".
  const virtualizer = useVirtualizer<HTMLElement, HTMLElement>({
    count: rows.length,
    estimateSize: () => estimatedRowHeight,
    getItemKey,
    getScrollElement: () => frame,
    measureElement: measureShown,
    overscan: VIRTUAL_OVERSCAN,
    // The heading is above the rows, and covers them once it sticks.
    scrollMargin: headerHeight,
    scrollPaddingStart: headerHeight,
  });
  const isShown = (virtualizer.scrollRect?.height ?? 0) > 0;

  React.useLayoutEffect(() => {
    const height = bodyRef.current?.offsetTop ?? 0;
    if (isShown && height > 0) {
      setHeaderHeight(height);
    }
  }, [isShown]);

  // Once for each row, so that a new sorting or an opened tab doesn't undo the user's scrolling.
  const reachedRowIdRef = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (scrollToRowId === null) {
      reachedRowIdRef.current = null;
      return;
    }
    if (!isShown || reachedRowIdRef.current === scrollToRowId) {
      return;
    }
    reachedRowIdRef.current = scrollToRowId;
    const index = rows.findIndex((row) => row.id === scrollToRowId);
    const item = virtualizer.measurementsCache[index];
    if (item === undefined) {
      return;
    }
    const top = virtualizer.scrollOffset ?? 0;
    const isInSight =
      item.start >= top + headerHeight &&
      item.end <= top + (virtualizer.scrollRect?.height ?? 0);
    // In the middle, because the edge of the table can be outside of the window.
    if (!isInSight) {
      virtualizer.scrollToIndex(index, { align: "center" });
    }
  }, [headerHeight, isShown, rows, scrollToRowId, virtualizer]);

  const virtualRows = virtualizer.getVirtualItems();
  const heightAbove = (virtualRows[0]?.start ?? headerHeight) - headerHeight;
  const heightBelow =
    virtualizer.getTotalSize() -
    ((virtualRows.at(-1)?.end ?? headerHeight) - headerHeight);

  return (
    <TableBody className={className} ref={bodyRef}>
      <DataTableSpacer height={heightAbove} />
      {virtualRows.map(({ index }) => {
        const row = rows[index];
        return row === undefined ? null : (
          <DataTableRow
            key={row.id}
            row={row}
            rowIndex={index}
            ariaRowIndex={index + headerRowCount + 1}
            leafColumns={leafColumns}
            getRowProps={getRowProps}
            measureRef={virtualizer.measureElement}
          />
        );
      })}
      <DataTableSpacer height={heightBelow} />
    </TableBody>
  );
}

function DataTableSpacer({ height }: { height: number }) {
  return height > 0 ? (
    <tr aria-hidden="true">
      {/* oxlint-disable-next-line jsx-a11y/control-has-associated-label -- Only takes up room. */}
      <td style={{ height, padding: 0 }} />
    </tr>
  ) : null;
}

interface DataTableResultStatusProps<TData extends RowData> {
  table: ReactTable<DataTableFeatures, TData, unknown>;
}

function DataTableResultStatus<TData extends RowData>({
  table,
}: DataTableResultStatusProps<TData>) {
  return (
    <table.Subscribe
      selector={(state) =>
        getResultStatusText(table, state.pagination.pageIndex)
      }
    >
      {(text) => (
        <DataTableResultStatusText
          text={text}
          isSettled={(table.options.status ?? "idle") === "idle"}
        />
      )}
    </table.Subscribe>
  );
}

interface DataTableResultStatusTextProps {
  text: string;
  isSettled: boolean;
}

interface ResultStatus {
  text: string;
  isSpoken: boolean;
}

function DataTableResultStatusText({
  text,
  isSettled,
}: DataTableResultStatusTextProps) {
  const [status, setStatus] = React.useState<ResultStatus | null>(
    isSettled ? { text, isSpoken: true } : null
  );

  React.useEffect(() => {
    if (!isSettled) {
      return;
    }
    const timer = setTimeout(
      () =>
        setStatus((previous) => {
          if (previous === null) {
            return { text, isSpoken: false };
          }
          return previous.text === text ? previous : { text, isSpoken: true };
        }),
      RESULT_STATUS_DELAY_MS
    );
    return () => clearTimeout(timer);
  }, [text, isSettled]);

  return (
    <div role="status" className="sr-only">
      {status?.isSpoken ? status.text : ""}
    </div>
  );
}

interface DataTableErrorNoticeProps {
  message: string;
  isRetrying: boolean;
  onRetry: (() => void) | undefined;
}

function DataTableErrorNotice({
  message,
  isRetrying,
  onRetry,
}: DataTableErrorNoticeProps) {
  return (
    <div
      data-slot="data-table-error"
      className="border-destructive/50 text-destructive flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm"
    >
      <p aria-hidden="true">{message}</p>
      {onRetry ? (
        <Button
          variant="outline"
          size="sm"
          disabled={isRetrying}
          onClick={onRetry}
        >
          Retry
        </Button>
      ) : null}
    </div>
  );
}

interface DataTableSkeletonBodyProps<TData extends RowData> {
  table: ReactTable<DataTableFeatures, TData, unknown>;
}

function DataTableSkeletonBody<TData extends RowData>({
  table,
}: DataTableSkeletonBodyProps<TData>) {
  return (
    <table.Subscribe selector={selectSkeletonState}>
      {({ pageSize }) => (
        <TableBody aria-hidden="true">
          {Array.from({ length: pageSize }, (_, rowIndex) => (
            <TableRow key={rowIndex}>
              {table.getVisibleLeafColumns().map((column) => (
                <TableCell key={column.id}>
                  <Skeleton className="h-5 w-full" />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      )}
    </table.Subscribe>
  );
}

interface DataTableActionBarProps<TData extends RowData> {
  table: ReactTable<DataTableFeatures, TData, unknown>;
  actionBar: React.ReactNode;
}

function DataTableActionBar<TData extends RowData>({
  table,
  actionBar,
}: DataTableActionBarProps<TData>) {
  return (
    <table.Subscribe selector={() => getVisibleSelectedRows(table).length > 0}>
      {(hasVisibleSelectedRows) => (hasVisibleSelectedRows ? actionBar : null)}
    </table.Subscribe>
  );
}

interface DataTableRowProps<TData extends RowData> {
  row: Row<DataTableFeatures, TData>;
  leafColumns: Column<DataTableFeatures, TData>[];
  getRowProps?: GetRowProps<TData>;
  ariaRowIndex?: number;
  measureRef?: React.Ref<HTMLTableRowElement>;
  rowIndex?: number;
}

const DataTableRow = React.memo(DataTableRowImpl) as typeof DataTableRowImpl;

function DataTableRowImpl<TData extends RowData>({
  row,
  leafColumns: _leafColumns,
  getRowProps,
  ariaRowIndex,
  measureRef,
  rowIndex,
}: DataTableRowProps<TData>) {
  // Re-renders on `leafColumns` changes; React Compiler would otherwise skip the unused prop.
  "use no memo";
  return (
    <Subscribe
      source={row.table.store}
      selector={(state) => ({
        columnOrder: state.columnOrder,
        columnPinning: state.columnPinning,
        columnVisibility: state.columnVisibility,
        isSelected: state.rowSelection[row.id] === true,
      })}
    >
      {({ isSelected }) => {
        const cells = row.getVisibleCells();
        const rowHeaderId = (
          cells.find((cell) => cell.column.accessorFn) ?? cells[0]
        )?.id;

        return (
          <TableRow
            data-state={isSelected ? "selected" : undefined}
            className="group/row"
            aria-rowindex={ariaRowIndex}
            data-index={rowIndex}
            ref={measureRef}
            {...getRowProps?.(row.original)}
          >
            {cells.map((cell) => (
              <DataTableCell
                key={cell.id}
                cell={cell}
                pinned={cell.column.getIsPinned()}
                isRowHeader={cell.id === rowHeaderId}
              />
            ))}
          </TableRow>
        );
      }}
    </Subscribe>
  );
}

interface DataTableCellProps<TData extends RowData> {
  cell: Cell<DataTableFeatures, TData>;
  pinned: ColumnPinningPosition;
  isRowHeader: boolean;
}

const DataTableCell = React.memo(DataTableCellImpl) as typeof DataTableCellImpl;

function DataTableCellImpl<TData extends RowData>({
  cell,
  pinned,
  isRowHeader,
}: DataTableCellProps<TData>) {
  if (isRowHeader) {
    return (
      <th
        data-slot="table-cell"
        scope="row"
        className={cn(
          "p-2 text-start align-middle font-normal whitespace-nowrap [&:has([role=checkbox])]:pe-0",
          getCellClassName(pinned)
        )}
        style={getColumnPinningStyle(cell.column, pinned)}
      >
        <FlexRender cell={cell} />
      </th>
    );
  }

  return (
    <TableCell
      className={getCellClassName(pinned)}
      style={getColumnPinningStyle(cell.column, pinned)}
    >
      <FlexRender cell={cell} />
    </TableCell>
  );
}

function selectLayoutState(state: TableState<DataTableFeatures>) {
  return {
    columnOrder: state.columnOrder,
    columnPinning: state.columnPinning,
    columnSizing: state.columnSizing,
    columnVisibility: state.columnVisibility,
  };
}

function selectSkeletonState(state: TableState<DataTableFeatures>) {
  return {
    columnOrder: state.columnOrder,
    columnVisibility: state.columnVisibility,
    pageSize: state.pagination.pageSize,
  };
}

function selectHeaderState(state: TableState<DataTableFeatures>) {
  return {
    columnOrder: state.columnOrder,
    columnPinning: state.columnPinning,
    columnVisibility: state.columnVisibility,
  };
}
