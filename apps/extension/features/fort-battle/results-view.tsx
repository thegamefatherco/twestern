import { DropIcon } from "@phosphor-icons/react/Drop";
import { WifiHighIcon } from "@phosphor-icons/react/WifiHigh";
import { WindIcon } from "@phosphor-icons/react/Wind";
import { useMemo } from "react";
import type { ReactNode } from "react";

import { TableSection } from "./battle-layout.tsx";
import {
  PlayerHealth,
  SIDE_NAMES,
  ShortNumber,
  SideBox,
  SideBoxes,
} from "./battle-parts.tsx";
import { playersBySide } from "./battle.ts";
import type {
  BattleOutcome,
  BattleResults,
  BattleSide,
  FortMap,
  ResultPlayer,
} from "./battle.ts";
import {
  CLASS_COLUMN,
  DAMAGE_DEALT_COLUMN,
  HEALTH_ICON,
  LEVEL_COLUMN,
  ROLE_COLUMNS,
  SHOT_COLUMNS,
  SIDE_COLUMN,
  statusColumn,
  townColumn,
} from "./fighter-columns.tsx";
import { PlayerTable } from "./player-table.tsx";
import { ReplayMap } from "./replay-map.tsx";
import type { BattleReplay } from "./replay.ts";
import { NO_SCORES, fightersOf, scoresOf } from "./roles.ts";
import type { PlayerScores } from "./roles.ts";
import { sumOf } from "./summary.ts";
import { RANGE_FILTER } from "./table-columns.tsx";
import type { PlayerColumn } from "./table-columns.tsx";
import { useHighlight } from "./use-highlight.ts";
import type { Highlight } from "./use-highlight.ts";
import { useReplay } from "./use-replay.ts";
import { useTowns } from "./use-towns.ts";

const OUTCOME_TEXTS: Readonly<Record<BattleOutcome, string>> = {
  ATTACKER_WIPED: "The fort was held: every attacker passed out.",
  DEFENDER_WIPED: "The fort fell: every defender passed out.",
  FINALROUND: "The fort was held until the last round.",
  FLAGLOST: "The fort fell: the attackers captured the flag.",
};

/** The class and the level come from the replay: the results don't have them. */
interface ResultRow extends PlayerScores, ResultPlayer {
  characterClass?: string;
  level?: number;
}

const isOut = ({ endHealth }: ResultPlayer): boolean => endHealth === 0;

const resultColumns = (
  hasReplay: boolean,
  towns: readonly string[]
): PlayerColumn<ResultRow>[] => [
  SIDE_COLUMN,
  ...(hasReplay ? [CLASS_COLUMN] : []),
  statusColumn(["standing", "out"], (player) =>
    isOut(player) ? "out" : "standing"
  ),
  {
    filter: RANGE_FILTER,
    icon: HEALTH_ICON,
    id: "health",
    label: "Health left",
    render: ({ endHealth, startHealth }) => (
      <PlayerHealth health={endHealth} maxHealth={startHealth} />
    ),
    shortLabel: "Health",
    value: ({ endHealth }) => endHealth,
    width: 84,
  },
  DAMAGE_DEALT_COLUMN,
  {
    filter: RANGE_FILTER,
    icon: <DropIcon weight="fill" />,
    id: "damage-taken",
    label: "Damage taken",
    shortLabel: "Taken",
    value: ({ damageTaken }) => damageTaken,
    width: 76,
  },
  ...SHOT_COLUMNS,
  {
    filter: RANGE_FILTER,
    icon: <WindIcon weight="bold" />,
    id: "dodges",
    label: "Dodges",
    value: ({ dodges }) => dodges,
    width: 82,
  },
  {
    filter: RANGE_FILTER,
    icon: <WifiHighIcon weight="bold" />,
    id: "online",
    label: "Rounds online",
    shortLabel: "Online",
    value: ({ roundsOnline }) => roundsOnline,
    width: 78,
  },
  ...ROLE_COLUMNS,
  ...(hasReplay ? [LEVEL_COLUMN] : []),
  townColumn(towns),
];

const ResultSide = ({
  players,
  side,
}: {
  players: readonly ResultPlayer[];
  side: BattleSide;
}) => (
  <SideBox
    health={sumOf(players, ({ endHealth }) => endHealth)}
    maxHealth={sumOf(players, ({ startHealth }) => startHealth)}
    playerCount={`${players.filter(isOut).length} of ${players.length} passed out`}
    side={side}
    title={SIDE_NAMES[side]}
  >
    <p className="text-muted-foreground tabular-nums">
      <ShortNumber value={sumOf(players, ({ damageDealt }) => damageDealt)} />{" "}
      damage dealt
    </p>
  </SideBox>
);

const Results = ({
  highlight,
  replay,
  results,
  showTable,
}: {
  highlight: Highlight;
  replay: BattleReplay | null;
  results: BattleResults;
  /** Puts the table next to the map, or by itself without one. */
  showTable: (table: ReactNode) => ReactNode;
}) => {
  const { pickedId, setRowId, tableIds, togglePicked } = highlight;
  const { players } = results;
  const towns = useTowns(players);
  const hasReplay = replay !== null;
  const columns = useMemo(
    () => resultColumns(hasReplay, towns),
    [hasReplay, towns]
  );
  const rows = useMemo((): ResultRow[] => {
    const fighters = new Map(
      replay?.fighters.map((entry) => [entry.id, entry])
    );
    // The replay, when there is one: then the map has the same labels.
    const scores = scoresOf(
      replay === null
        ? players.map(({ damageDealt, damageTaken, id, startHealth }) => ({
            damageDealt,
            damageTaken,
            id,
            maxHealth: startHealth,
          }))
        : fightersOf(replay)
    );
    return players.map((player) => {
      const fighter = fighters.get(player.id);
      return {
        ...player,
        ...(scores.get(player.id) ?? NO_SCORES),
        characterClass: fighter?.characterClass,
        level: fighter?.level,
      };
    });
  }, [players, replay]);
  return (
    <>
      {results.outcome === null ? null : (
        <p className="text-sm font-medium">{OUTCOME_TEXTS[results.outcome]}</p>
      )}
      <SideBoxes>
        {playersBySide(players).map(({ players: ofSide, side }) => (
          <ResultSide key={side} players={ofSide} side={side} />
        ))}
      </SideBoxes>
      {showTable(
        <PlayerTable
          columns={columns}
          highlightedIds={tableIds}
          isFaded={isOut}
          label="Players on both sides"
          onPick={togglePicked}
          onPoint={setRowId}
          pickedId={pickedId}
          players={rows}
          sortedBy={DAMAGE_DEALT_COLUMN.id}
        />
      )}
    </>
  );
};

/** The results with the recorded rounds of the battle. */
const ResultsWithReplay = ({
  map,
  ownId,
  replay,
  results,
}: {
  map: FortMap;
  ownId: number | null;
  replay: BattleReplay;
  results: BattleResults;
}) => {
  const highlight = useHighlight();
  // Not inside of the map, which starts over when the layout changes.
  const position = useReplay(replay);
  return (
    <Results
      highlight={highlight}
      replay={replay}
      results={results}
      showTable={(table) => (
        <ReplayMap
          highlight={highlight}
          isLive={false}
          map={map}
          ownId={ownId}
          position={position}
          replay={replay}
          table={table}
        />
      )}
    />
  );
};

const ResultsOnly = ({
  replay,
  results,
}: {
  replay: BattleReplay | null;
  results: BattleResults;
}) => (
  <Results
    highlight={useHighlight()}
    replay={replay}
    results={results}
    showTable={(table) => <TableSection>{table}</TableSection>}
  />
);

/**
 * A battle that is over. The map needs its rounds, from a recording or the game's log: without
 * them, there are only the results.
 */
export const ResultsView = ({
  map,
  ownId,
  replay,
  results,
}: {
  map: FortMap | null;
  ownId: number | null;
  replay: BattleReplay | null;
  results: BattleResults;
}) =>
  map === null || replay === null ? (
    <ResultsOnly replay={replay} results={results} />
  ) : (
    <ResultsWithReplay
      map={map}
      ownId={ownId}
      replay={replay}
      results={results}
    />
  );
