import { SortAscendingIcon } from "@phosphor-icons/react/SortAscending";
import { SortDescendingIcon } from "@phosphor-icons/react/SortDescending";
import { Button } from "@western/ui/components/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@western/ui/components/select";
import type { useDataTable } from "@western/ui/hooks/use-data-table";
import { getColumnLabel } from "@western/ui/lib/column-label";

/** Sorts by any column, also by those that are hidden and have no heading to click. */
export const TableSort = <T extends object>({
  table,
}: {
  table: ReturnType<typeof useDataTable<T>>["table"];
}) => {
  const items = table
    .getAllLeafColumns()
    .filter((column) => column.getCanSort())
    .map((column) => ({ label: getColumnLabel(column), value: column.id }));
  return (
    <table.Subscribe selector={({ sorting }) => sorting[0]}>
      {(sorting) => (
        <div className="flex">
          <Select
            items={items}
            onValueChange={(id: string | null) => {
              if (id !== null) {
                table.setSorting([{ desc: sorting?.desc ?? true, id }]);
              }
            }}
            value={sorting?.id ?? null}
          >
            <SelectTrigger aria-label="Sort by" className="max-w-44">
              <span className="text-muted-foreground">Sort by</span>
              <SelectValue placeholder="nothing" />
            </SelectTrigger>
            <SelectContent>
              {items.map(({ label, value }) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            aria-label={
              sorting?.desc
                ? "Descending. Sort ascending"
                : "Ascending. Sort descending"
            }
            className="border-l-0"
            disabled={sorting === undefined}
            onClick={() => {
              if (sorting !== undefined) {
                table.setSorting([{ desc: !sorting.desc, id: sorting.id }]);
              }
            }}
            size="icon"
            title={sorting?.desc ? "Descending" : "Ascending"}
            variant="outline"
          >
            {sorting?.desc ? (
              <SortDescendingIcon aria-hidden />
            ) : (
              <SortAscendingIcon aria-hidden />
            )}
          </Button>
        </div>
      )}
    </table.Subscribe>
  );
};
