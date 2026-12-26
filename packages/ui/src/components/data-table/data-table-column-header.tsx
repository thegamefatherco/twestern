/* oxlint-disable no-shadow -- Vendored: kept close to the original. */
"use client";

import { Subscribe } from "@tanstack/react-table";
import type {
  Column,
  RowData,
  SortDirection,
  SortingState,
} from "@tanstack/react-table";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@western/ui/components/dropdown-menu";
import { useDirection } from "@western/ui/components/ui/direction";
import { getColumnLabel } from "@western/ui/lib/column-label";
import type { DataTableFeatures } from "@western/ui/lib/data-table-features";
import { hideColumn } from "@western/ui/lib/hide-column";
import { cn } from "cn";
import { ChevronDown, ChevronUp, ChevronsUpDown, EyeOff } from "lucide-react";
import * as React from "react";

interface DataTableColumnHeaderProps<
  TData extends RowData,
  TValue,
> extends React.ComponentProps<typeof DropdownMenuTrigger> {
  column: Column<DataTableFeatures, TData, TValue>;
  label?: string;
  /** Not in Dice UI: shown instead of the label, such as an icon. The label stays as its name. */
  children?: React.ReactNode;
}

export function DataTableColumnHeader<TData extends RowData, TValue>({
  column,
  label = getColumnLabel(column),
  className,
  children,
  ...props
}: DataTableColumnHeaderProps<TData, TValue>) {
  if (!column.getCanSort() && !column.getCanHide()) {
    return (
      <div title={label} className={cn("truncate", className)}>
        {children ?? label}
      </div>
    );
  }

  return (
    <Subscribe
      source={column.table.store}
      selector={(state) => ({
        isVisible: state.columnVisibility[column.id] !== false,
        sortDirection: getSortDirection(state.sorting, column.id),
      })}
    >
      {(headerState) => (
        <DataTableColumnHeaderMenu
          column={column}
          label={label}
          className={className}
          isVisible={headerState.isVisible}
          sortDirection={headerState.sortDirection}
          {...props}
        >
          {children}
        </DataTableColumnHeaderMenu>
      )}
    </Subscribe>
  );
}

interface DataTableColumnHeaderMenuProps<
  TData extends RowData,
  TValue,
> extends DataTableColumnHeaderProps<TData, TValue> {
  label: string;
  isVisible: boolean;
  sortDirection: SortDirection | "none";
}

function DataTableColumnHeaderMenu<TData extends RowData, TValue>({
  column,
  label,
  className,
  isVisible,
  sortDirection,
  children,
  ...props
}: DataTableColumnHeaderMenuProps<TData, TValue>) {
  const labelRef = React.useRef<HTMLElement>(null);
  const dir = useDirection();

  function onSortDirectionChange(direction: SortDirection) {
    if (sortDirection === direction) {
      column.clearSorting();
      return;
    }

    column.table.setSorting((prev) => {
      const sort = { id: column.id, desc: direction === "desc" };
      if (!column.getCanMultiSort()) {
        return [sort];
      }
      return [sort, ...prev.filter((item) => item.id !== column.id)].slice(
        0,
        column.table.options.maxMultiSortColCount
      );
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "-ms-1.5 flex h-8 max-w-[calc(100%+(--spacing(1.5)))] min-w-0 items-center gap-1.5 rounded-md px-2 py-1.5 hover:bg-accent focus:ring-1 focus:ring-ring focus:outline-none data-[state=open]:bg-accent rtl:flex-row-reverse [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground",
          className
        )}
        title={label}
        aria-label={children === undefined ? undefined : label}
        {...props}
      >
        <bdi ref={labelRef} className="truncate">
          {children ?? label}
        </bdi>
        {column.getCanSort() &&
          (sortDirection === "desc" ? (
            <ChevronDown />
          ) : sortDirection === "asc" ? (
            <ChevronUp />
          ) : (
            <ChevronsUpDown />
          ))}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        dir={dir}
        align="start"
        className="data-closed:fill-mode-forwards w-28"
      >
        {column.getCanSort() && (
          <>
            <DropdownMenuCheckboxItem
              closeOnClick
              className="[&_svg]:text-muted-foreground"
              checked={sortDirection === "asc"}
              onClick={() => onSortDirectionChange("asc")}
            >
              <ChevronUp />
              Asc
            </DropdownMenuCheckboxItem>
            <DropdownMenuCheckboxItem
              closeOnClick
              className="[&_svg]:text-muted-foreground"
              checked={sortDirection === "desc"}
              onClick={() => onSortDirectionChange("desc")}
            >
              <ChevronDown />
              Desc
            </DropdownMenuCheckboxItem>
          </>
        )}
        {column.getCanHide() && (
          <DropdownMenuCheckboxItem
            closeOnClick
            className="[&_svg]:text-muted-foreground"
            checked={!isVisible}
            onClick={() => hideColumn(column, labelRef.current)}
          >
            <EyeOff />
            Hide
          </DropdownMenuCheckboxItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function getSortDirection(
  sorting: SortingState,
  columnId: string
): SortDirection | "none" {
  const sort = sorting.find((sort) => sort.id === columnId);
  if (!sort) {
    return "none";
  }
  return sort.desc ? "desc" : "asc";
}
