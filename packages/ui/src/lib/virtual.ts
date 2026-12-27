/** What our virtual lists and tables share. */
import { measureElement } from "@tanstack/react-virtual";
import type { VirtualizerOptions } from "@tanstack/react-virtual";

/**
 * Measures a row, but keeps the size it had while it is hidden, such as in a tab that isn't open.
 * As zero, every row would seem to fit once the tab opens.
 */
export const measureShown: VirtualizerOptions<
  HTMLElement,
  HTMLElement
>["measureElement"] = (element, entry, instance) => {
  const size = measureElement(element, entry, instance);
  if (size > 0) {
    return size;
  }
  const index = instance.indexFromElement(element);
  return (
    instance.measurementsCache[index]?.size ??
    instance.options.estimateSize(index)
  );
};
