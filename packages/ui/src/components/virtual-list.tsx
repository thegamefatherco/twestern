import { useVirtualizer } from "@tanstack/react-virtual";
import { ScrollArea } from "@western/ui/components/scroll-area";
import { measureShown } from "@western/ui/lib/virtual";
import { useCallback, useEffect, useRef } from "react";
import type { ComponentProps, ReactNode } from "react";

const OVERSCAN = 6;

/** A list that scrolls by itself and only has the items in the page that are in sight. */
export function VirtualList<T>({
  className,
  estimatedSize,
  getItemProps,
  getKey,
  items,
  label,
  onPointerLeave,
  renderItem,
  scrollToIndex,
}: {
  /** Has to limit the height, or else everything is in sight. */
  className?: string;
  /** About how high an item is, in pixels. Each one is measured once it is there. */
  estimatedSize: number;
  getItemProps?: (item: T, index: number) => ComponentProps<"li">;
  /** Keep the same function between renders. */
  getKey: (item: T, index: number) => number | string;
  items: readonly T[];
  label?: string;
  onPointerLeave?: () => void;
  renderItem: (item: T, index: number) => ReactNode;
  /** Goes to the middle whenever it changes. Only the list moves, never the page. */
  scrollToIndex?: number;
}) {
  // The virtualizer stays the same object, which React Compiler would take for no change.
  "use no memo";
  const viewportRef = useRef<HTMLDivElement>(null);
  const getItemKey = useCallback(
    (index: number) => {
      const item = items[index];
      return item === undefined ? index : getKey(item, index);
    },
    [getKey, items]
  );
  // oxlint-disable-next-line react/incompatible-library -- Handled by "use no memo".
  const virtualizer = useVirtualizer<HTMLElement, HTMLElement>({
    count: items.length,
    estimateSize: () => estimatedSize,
    getItemKey,
    getScrollElement: () => viewportRef.current,
    measureElement: measureShown,
    overscan: OVERSCAN,
  });

  const isShown = (virtualizer.scrollRect?.height ?? 0) > 0;
  useEffect(() => {
    if (isShown && scrollToIndex !== undefined && scrollToIndex >= 0) {
      virtualizer.scrollToIndex(scrollToIndex, { align: "center" });
    }
  }, [isShown, scrollToIndex, virtualizer]);

  return (
    <ScrollArea className={className} viewportRef={viewportRef}>
      <ol
        aria-label={label}
        className="relative w-full"
        onPointerLeave={onPointerLeave}
        style={{ height: virtualizer.getTotalSize() }}
      >
        {virtualizer.getVirtualItems().map(({ index, key, start }) => {
          const item = items[index];
          if (item === undefined) {
            return null;
          }
          const { style, ...props } = getItemProps?.(item, index) ?? {};
          return (
            <li
              aria-posinset={index + 1}
              aria-setsize={items.length}
              {...props}
              data-index={index}
              key={key}
              ref={virtualizer.measureElement}
              style={{
                ...style,
                left: 0,
                position: "absolute",
                right: 0,
                top: 0,
                transform: `translateY(${start}px)`,
              }}
            >
              {renderItem(item, index)}
            </li>
          );
        })}
      </ol>
    </ScrollArea>
  );
}
