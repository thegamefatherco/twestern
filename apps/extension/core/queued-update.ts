/** The part of a WXT storage item a queued update needs. */
export interface UpdatableItem<T> {
  getValue: () => Promise<T>;
  setValue: (value: T) => Promise<void>;
}

/** Turns the stored value into the next one. */
export type Updater<T> = (current: T) => T;

/**
 * Serializes read-modify-write updates of one storage item. Writes from game pages arrive in
 * bursts (several tabs, several servers): without a queue, two updates read the same value and
 * the second overwrites the first. A failed update is logged and doesn't block the next one.
 */
export const createQueuedUpdater = <T>(
  item: UpdatableItem<T>,
  label: string
): ((update: Updater<T>) => Promise<void>) => {
  let pending: Promise<void> = Promise.resolve();

  const run = async (
    previous: Promise<void>,
    update: Updater<T>
  ): Promise<void> => {
    await previous;
    try {
      await item.setValue(update(await item.getValue()));
    } catch (error) {
      console.error(`[western] Could not update ${label}`, error);
    }
  };

  return async (update) => {
    pending = run(pending, update);
    await pending;
  };
};
