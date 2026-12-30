/**
 * The fort battles on the user's disk, in IndexedDB. Unlike extension storage, it has room for
 * many of them. Each change reads and writes in one transaction, so the background can add
 * rounds while the panel adds files to the same battle.
 */
import {
  continueBattle,
  fillBattle,
  mayBePast,
  mayContinue,
  startBattle,
  summaryOf,
} from "./saved-battle.ts";
import type {
  BattleSummary,
  IncomingRound,
  SavedBattle,
} from "./saved-battle.ts";

const DATABASE = "fort-battles";
const VERSION = 1;
const BATTLES = "battles";
const SUMMARIES = "summaries";
/** Tells the panels which battle changed, by its id. */
const CHANNEL = "western-fort-battles";

const resultOf = async <T>(request: IDBRequest<T>): Promise<T> => {
  const { promise, reject, resolve } = Promise.withResolvers<T>();
  request.addEventListener("success", () => {
    resolve(request.result);
  });
  request.addEventListener("error", () => {
    reject(new Error("A database request failed", { cause: request.error }));
  });
  return await promise;
};

const openDatabase = async (): Promise<IDBDatabase> => {
  const request = indexedDB.open(DATABASE, VERSION);
  request.addEventListener("upgradeneeded", () => {
    request.result.createObjectStore(BATTLES, { keyPath: "id" });
    request.result.createObjectStore(SUMMARIES, { keyPath: "id" });
  });
  return await resultOf(request);
};

interface Stores {
  battles: IDBObjectStore;
  summaries: IDBObjectStore;
}

/** Runs `work` in one transaction: all of it is saved, or nothing. It may only wait for the stores. */
const inTransaction = async <T>(
  mode: IDBTransactionMode,
  work: (stores: Stores) => Promise<T>
): Promise<T> => {
  // Opened each time: it is quick, and an open database would be in the way of a later version.
  const database = await openDatabase();
  try {
    const transaction = database.transaction([BATTLES, SUMMARIES], mode);
    const { promise, reject, resolve } = Promise.withResolvers<null>();
    transaction.addEventListener("complete", () => {
      resolve(null);
    });
    transaction.addEventListener("abort", () => {
      reject(
        new Error("The battle could not be saved", { cause: transaction.error })
      );
    });
    const run = async (): Promise<T> => {
      try {
        return await work({
          battles: transaction.objectStore(BATTLES),
          summaries: transaction.objectStore(SUMMARIES),
        });
      } catch (error) {
        try {
          transaction.abort();
        } catch {
          // A failed request has already undone everything.
        }
        throw error;
      }
    };
    const [result] = await Promise.all([run(), promise]);
    return result;
  } finally {
    database.close();
  }
};

const tellPanels = (id: string): void => {
  const channel = new BroadcastChannel(CHANNEL);
  // Only this extension's own pages are on the channel; it takes no target.
  // oxlint-disable-next-line unicorn/require-post-message-target-origin
  channel.postMessage(id);
  channel.close();
};

const put = async (
  { battles, summaries }: Stores,
  battle: SavedBattle
): Promise<void> => {
  await resultOf(battles.put(battle));
  await resultOf(summaries.put(summaryOf(battle)));
};

const getBattle = async (
  { battles }: Stores,
  id: string
): Promise<SavedBattle | undefined> =>
  await resultOf<SavedBattle | undefined>(battles.get(id));

const getSummaries = async ({ summaries }: Stores): Promise<BattleSummary[]> =>
  await resultOf<BattleSummary[]>(summaries.getAll());

/** Adds a round to the battle it belongs to, or begins a new one. Resolves to the battle's id. */
export const saveRound = async (round: IncomingRound): Promise<string> => {
  const id = await inTransaction("readwrite", async (stores) => {
    const candidates = await getSummaries(stores);
    for (const summary of candidates) {
      if (!mayContinue(summary, round)) {
        continue;
      }
      // One after the other: there is hardly ever more than one.
      // oxlint-disable-next-line no-await-in-loop
      const saved = await getBattle(stores, summary.id);
      const continued =
        saved === undefined ? null : continueBattle(saved, round);
      if (continued !== null) {
        // oxlint-disable-next-line no-await-in-loop
        await put(stores, continued);
        return continued.id;
      }
    }
    const started = startBattle(crypto.randomUUID(), round);
    await put(stores, started);
    return started.id;
  });
  tellPanels(id);
  return id;
};

/**
 * Fills the gaps of the recording of a past battle. Resolves to the recording's id; `null` when
 * the battle isn't saved.
 */
export const fillSavedBattle = async (
  past: SavedBattle,
  endedAt: number
): Promise<string | null> => {
  const id = await inTransaction("readwrite", async (stores) => {
    const candidates = await getSummaries(stores);
    for (const summary of candidates) {
      if (!mayBePast(summary, past, endedAt)) {
        continue;
      }
      // One after the other: there is hardly ever more than one.
      // oxlint-disable-next-line no-await-in-loop
      const saved = await getBattle(stores, summary.id);
      const filled = saved === undefined ? null : fillBattle(saved, past);
      if (filled !== null) {
        // oxlint-disable-next-line no-await-in-loop
        await put(stores, filled);
        return filled.id;
      }
    }
    return null;
  });
  if (id !== null) {
    tellPanels(id);
  }
  return id;
};

/** Saves a whole battle, unless it is there already: files may have been added to it since. */
export const saveBattle = async (battle: SavedBattle): Promise<void> => {
  await inTransaction("readwrite", async (stores) => {
    if ((await getBattle(stores, battle.id)) === undefined) {
      await put(stores, battle);
    }
  });
  tellPanels(battle.id);
};

/** Changes a saved battle. Resolves to the new one; `null` when it was deleted in the meantime. */
export const changeBattle = async (
  id: string,
  change: (battle: SavedBattle) => SavedBattle
): Promise<SavedBattle | null> => {
  const changed = await inTransaction("readwrite", async (stores) => {
    const saved = await getBattle(stores, id);
    if (saved === undefined) {
      return null;
    }
    const next = change(saved);
    await put(stores, next);
    return next;
  });
  tellPanels(id);
  return changed;
};

export const deleteBattle = async (id: string): Promise<void> => {
  await inTransaction("readwrite", async ({ battles, summaries }) => {
    await resultOf(battles.delete(id));
    await resultOf(summaries.delete(id));
  });
  tellPanels(id);
};

/** Deletes every battle, of all worlds. */
export const deleteAllBattles = async (): Promise<void> => {
  const ids = await inTransaction("readwrite", async (stores) => {
    const deleted = await getSummaries(stores);
    await resultOf(stores.battles.clear());
    await resultOf(stores.summaries.clear());
    return deleted.map(({ id }) => id);
  });
  for (const id of ids) {
    tellPanels(id);
  }
};

export const loadBattle = async (id: string): Promise<SavedBattle | null> =>
  await inTransaction(
    "readonly",
    async (stores) => (await getBattle(stores, id)) ?? null
  );

/** The latest first. */
export const listBattles = async (): Promise<BattleSummary[]> => {
  const summaries = await inTransaction("readonly", getSummaries);
  return summaries.toSorted((a, b) => b.startedAt - a.startedAt);
};

/** Calls back with the id of each battle that changes. Returns how to stop. */
export const watchBattles = (onChange: (id: string) => void): (() => void) => {
  const channel = new BroadcastChannel(CHANNEL);
  channel.addEventListener("message", ({ data }: MessageEvent<string>) => {
    onChange(data);
  });
  return () => {
    channel.close();
  };
};
