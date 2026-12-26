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
 * Resolves to whether the update was saved.
 */
export const createQueuedUpdater = <T>(
  item: UpdatableItem<T>,
  label: string
): ((update: Updater<T>) => Promise<boolean>) => {
  let pending: Promise<boolean> = Promise.resolve(true);

  const run = async (
    previous: Promise<boolean>,
    update: Updater<T>
  ): Promise<boolean> => {
    await previous;
    try {
      await item.setValue(update(await item.getValue()));
      return true;
    } catch (error) {
      console.error(`[western] Could not update ${label}`, error);
      return false;
    }
  };

  return async (update) => {
    pending = run(pending, update);
    return await pending;
  };
};

/** The same for an item with a value for each world, by host: updates one world's value. */
export const createServerUpdater = <T>(
  item: UpdatableItem<Record<string, T>>,
  label: string
): ((
  server: string,
  /** Gets `undefined` for a world without a stored value. */
  update: (current: T | undefined) => T
) => Promise<boolean>) => {
  const updateServers = createQueuedUpdater(item, label);
  return async (server, update) =>
    await updateServers((servers) => ({
      ...servers,
      [server]: update(servers[server]),
    }));
};
