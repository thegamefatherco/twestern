import {
  Fact,
  Facts,
  HealthBar,
  PlayerHealth,
  SIDE_NAMES,
  Section,
  formatNumber,
} from "./battle-parts.tsx";
import { battleSideSchema } from "./messages.ts";
import type { BattleSide } from "./messages.ts";
import { PlayerTable } from "./player-table.tsx";
import type { PlayerColumn } from "./player-table.tsx";
import type { BattleResults, ResultPlayer } from "./read-calls.ts";
import { sumOf } from "./summary.ts";

const OUTCOME_TEXTS: Readonly<
  Record<NonNullable<BattleResults["outcome"]>, string>
> = {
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
  { id: "town", label: "Town", value: ({ town }) => town, width: 140 },
];

const isOut = ({ endHealth }: ResultPlayer): boolean => endHealth === 0;

const ResultSide = ({
  players,
  side,
}: {
  players: readonly ResultPlayer[];
  side: BattleSide;
}) => (
  <section className="flex min-w-0 flex-1 basis-56 flex-col gap-3 border p-3">
    <h2 className="text-sm font-medium">{SIDE_NAMES[side]}</h2>
    <Facts>
      <Fact label="Players">{players.length}</Fact>
      <Fact label="Passed out">{players.filter(isOut).length}</Fact>
      <Fact label="Damage dealt">
        {formatNumber(sumOf(players, ({ damageDealt }) => damageDealt))}
      </Fact>
    </Facts>
    <HealthBar
      health={sumOf(players, ({ endHealth }) => endHealth)}
      maxHealth={sumOf(players, ({ startHealth }) => startHealth)}
    />
  </section>
);

/** A battle that is over. The game doesn't send its players' classes or levels. */
export const ResultsView = ({ results }: { results: BattleResults }) => {
  const sides = battleSideSchema.options.map((side) => ({
    players: results.players.filter((player) => player.side === side),
    side,
  }));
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
