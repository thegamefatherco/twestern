import { DropIcon } from "@phosphor-icons/react/Drop";
import { WifiHighIcon } from "@phosphor-icons/react/WifiHigh";
import { WindIcon } from "@phosphor-icons/react/Wind";

import {
  MapAndTable,
  PlayerHealth,
  SIDE_NAMES,
  Section,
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
  DAMAGE_DEALT_COLUMN,
  HEALTH_ICON,
  SHOT_COLUMNS,
  SIDE_COLUMN,
  TOWN_COLUMN,
} from "./fighter-columns.tsx";
import { PlayerTable } from "./player-table.tsx";
import type { PlayerColumn } from "./player-table.tsx";
import { ReplayMap } from "./replay-map.tsx";
import type { BattleReplay } from "./replay.ts";
import { sumOf } from "./summary.ts";
import { useHighlight } from "./use-highlight.ts";
import type { Highlight } from "./use-highlight.ts";
import { useReplay } from "./use-replay.ts";

const OUTCOME_TEXTS: Readonly<Record<BattleOutcome, string>> = {
  ATTACKER_WIPED: "The fort was held: every attacker passed out.",
  DEFENDER_WIPED: "The fort fell: every defender passed out.",
  FINALROUND: "The fort was held until the last round.",
  FLAGLOST: "The fort fell: the attackers captured the flag.",
};

const COLUMNS: readonly PlayerColumn<ResultPlayer>[] = [
  SIDE_COLUMN,
  {
    icon: HEALTH_ICON,
    id: "health",
    label: "Health left",
    render: ({ endHealth, startHealth }) => (
      <PlayerHealth health={endHealth} maxHealth={startHealth} />
    ),
    shortLabel: "Health",
    value: ({ endHealth }) => endHealth,
    width: 72,
  },
  DAMAGE_DEALT_COLUMN,
  {
    icon: <DropIcon weight="fill" />,
    id: "damage-taken",
    label: "Damage taken",
    shortLabel: "Taken",
    value: ({ damageTaken }) => damageTaken,
    width: 60,
  },
  ...SHOT_COLUMNS,
  {
    icon: <WindIcon weight="bold" />,
    id: "dodges",
    label: "Dodges",
    value: ({ dodges }) => dodges,
    width: 50,
  },
  {
    icon: <WifiHighIcon weight="bold" />,
    id: "online",
    label: "Rounds online",
    shortLabel: "Online",
    value: ({ roundsOnline }) => roundsOnline,
    width: 54,
  },
  TOWN_COLUMN,
];

const isOut = ({ endHealth }: ResultPlayer): boolean => endHealth === 0;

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

/** The recorded rounds of a battle that is over. */
const ResultsMap = ({
  highlight,
  map,
  ownId,
  replay,
}: {
  highlight: Highlight;
  map: FortMap;
  ownId: number | null;
  replay: BattleReplay;
}) => {
  const position = useReplay(replay);
  return (
    <ReplayMap
      highlight={highlight}
      isLive={false}
      lastRound={replay.rounds.at(-1)?.round ?? position.battle.round}
      map={map}
      ownId={ownId}
      position={position}
    />
  );
};

/**
 * A battle that is over. The game doesn't send its players' classes, levels or places: only a
 * battle that was recorded has a map.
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
}) => {
  const highlight = useHighlight();
  const { pickedId, setRowId, tableIds } = highlight;
  return (
    <>
      {results.outcome === null ? null : (
        <p className="text-sm font-medium">{OUTCOME_TEXTS[results.outcome]}</p>
      )}
      <SideBoxes>
        {playersBySide(results.players).map(({ players, side }) => (
          <ResultSide key={side} players={players} side={side} />
        ))}
      </SideBoxes>
      <MapAndTable
        map={
          map === null || replay === null ? null : (
            <ResultsMap
              highlight={highlight}
              map={map}
              ownId={ownId}
              replay={replay}
            />
          )
        }
        table={
          <Section title="Players">
            <PlayerTable
              columns={COLUMNS}
              highlightedIds={tableIds}
              isFaded={isOut}
              label="Players on both sides"
              onPoint={setRowId}
              pickedId={pickedId}
              players={results.players}
              sortedBy={DAMAGE_DEALT_COLUMN.id}
            />
          </Section>
        }
      />
    </>
  );
};
