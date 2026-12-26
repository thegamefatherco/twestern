import { Fact } from "@western/ui/components/fact";
import { Gauge } from "@western/ui/components/gauge";
import { formatNumber } from "@western/ui/lib/text";

import {
  Facts,
  PlayerHealth,
  SIDE_NAMES,
  Section,
  SideBox,
} from "./battle-parts.tsx";
import { playersBySide } from "./battle.ts";
import type {
  BattleOutcome,
  BattleResults,
  BattleSide,
  ResultPlayer,
} from "./battle.ts";
import { TOWN_COLUMN } from "./fighter-columns.tsx";
import { PlayerTable } from "./player-table.tsx";
import type { PlayerColumn } from "./player-table.tsx";
import { sumOf } from "./summary.ts";

const OUTCOME_TEXTS: Readonly<Record<BattleOutcome, string>> = {
  ATTACKER_WIPED: "The fort was held: every attacker passed out.",
  DEFENDER_WIPED: "The fort fell: every defender passed out.",
  FINALROUND: "The fort was held until the last round.",
  FLAGLOST: "The fort fell: the attackers captured the flag.",
};

const COLUMNS: readonly PlayerColumn<ResultPlayer>[] = [
  {
    id: "health",
    label: "Health left",
    render: ({ endHealth, startHealth }) => (
      <PlayerHealth health={endHealth} maxHealth={startHealth} />
    ),
    value: ({ endHealth }) => endHealth,
    width: 140,
  },
  {
    id: "damage-dealt",
    label: "Damage dealt",
    value: ({ damageDealt }) => damageDealt,
    width: 130,
  },
  {
    id: "damage-taken",
    label: "Damage taken",
    value: ({ damageTaken }) => damageTaken,
    width: 130,
  },
  { id: "hits", label: "Hits", value: ({ hits }) => hits, width: 80 },
  { id: "misses", label: "Misses", value: ({ misses }) => misses, width: 90 },
  { id: "dodges", label: "Dodges", value: ({ dodges }) => dodges, width: 95 },
  {
    id: "online",
    label: "Rounds online",
    value: ({ roundsOnline }) => roundsOnline,
    width: 130,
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
  <SideBox title={SIDE_NAMES[side]}>
    <Facts>
      <Fact label="Players">{players.length}</Fact>
      <Fact label="Passed out">{players.filter(isOut).length}</Fact>
      <Fact label="Damage dealt">
        {formatNumber(sumOf(players, ({ damageDealt }) => damageDealt))}
      </Fact>
    </Facts>
    <Gauge
      label="Health"
      max={sumOf(players, ({ startHealth }) => startHealth)}
      value={sumOf(players, ({ endHealth }) => endHealth)}
    />
  </SideBox>
);

/** A battle that is over. The game doesn't send its players' classes or levels. */
export const ResultsView = ({ results }: { results: BattleResults }) => {
  const sides = playersBySide(results.players);
  return (
    <>
      {results.outcome === null ? null : (
        <p className="text-sm font-medium">{OUTCOME_TEXTS[results.outcome]}</p>
      )}
      <div className="flex flex-wrap gap-2">
        {sides.map(({ players, side }) => (
          <ResultSide key={side} players={players} side={side} />
        ))}
      </div>
      {sides.map(({ players, side }) => (
        <Section key={side} title={SIDE_NAMES[side]}>
          <PlayerTable
            columns={COLUMNS}
            isFaded={isOut}
            label={SIDE_NAMES[side]}
            players={players}
          />
        </Section>
      ))}
    </>
  );
};
