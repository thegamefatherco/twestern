import { useMemo } from "react";

const separator = "\n";

/** The towns of the players, by name. The same array until one is added or gone, so that an open filter stays open. */
export const useTowns = (
  players: readonly { town: string | null }[]
): readonly string[] => {
  const names = [
    ...new Set(players.flatMap(({ town }) => (town === null ? [] : [town]))),
  ]
    .toSorted((a, b) => a.localeCompare(b))
    .join(separator);
  return useMemo(() => (names === "" ? [] : names.split(separator)), [names]);
};
