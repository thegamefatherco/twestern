import type { FortMap } from "./battle.ts";
import type { BattleReplay } from "./replay.ts";

/** Tells our files from any other JSON. */
export const REPLAY_FORMAT = "western-fort-battle";
/**
 * Goes up when older versions of Western can't read the file any more. Since 2, a round can leave
 * open for how long the flag was held.
 */
export const REPLAY_VERSION = 2;
/** All that this version can read. */
export const READABLE_VERSIONS = [1, REPLAY_VERSION] as const;

/** A battle the user saved, with all that is needed to show it again. */
export interface ReplayFile {
  format: typeof REPLAY_FORMAT;
  map: FortMap;
  replay: BattleReplay;
  /** Real time, in milliseconds. */
  savedAt: number;
  /** The host of the battle's world. */
  server: string;
  version: (typeof READABLE_VERSIONS)[number];
}

/** Everything of a file that isn't the same in all of them. */
export type SavedReplay = Omit<ReplayFile, "format" | "version">;

export const toReplayText = (saved: SavedReplay): string =>
  JSON.stringify({
    ...saved,
    format: REPLAY_FORMAT,
    version: REPLAY_VERSION,
  } satisfies ReplayFile);

const TWO_DIGITS = 2;
const pad = (value: number): string => String(value).padStart(TWO_DIGITS, "0");

/** "fort-12-2026-12-26-1830.json", in the user's own time. */
export const replayFileName = ({
  replay: { fortId },
  savedAt,
}: Pick<SavedReplay, "replay" | "savedAt">): string => {
  const date = new Date(savedAt);
  const day = [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
  ].join("-");
  return `fort-${fortId}-${day}-${pad(date.getHours())}${pad(date.getMinutes())}.json`;
};

/** Lets the browser save the file, like any download. */
export const downloadReplay = (saved: SavedReplay): void => {
  const url = URL.createObjectURL(
    new Blob([toReplayText(saved)], { type: "application/json" })
  );
  const link = document.createElement("a");
  link.download = replayFileName(saved);
  link.href = url;
  link.click();
  URL.revokeObjectURL(url);
};
