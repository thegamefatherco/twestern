import { gaugeText } from "@western/ui/lib/gauge";
import { capitalize } from "@western/ui/lib/text";
import { memo, useId, useMemo, useState } from "react";
import type { KeyboardEvent, MouseEvent, ReactNode } from "react";

import { SIDE_NAMES, Section } from "./battle-parts.tsx";
import type { BattleSide, FortMap } from "./battle.ts";
import {
  cellOfPlayer,
  occupiedCells,
  pointOf,
  sectorBorders,
  sectorLabels,
  stepFrom,
} from "./map-layout.ts";
import type { MapPlayer, OccupiedCell } from "./map-layout.ts";
import { CELL_SIZE, Marker, MarkerShapes } from "./map-marker.tsx";

/** In the drawing's units, like the size of a cell. */
const LABEL_SIZE = 18;
/** How wide a bold letter is, as a share of its height. */
const LETTER_WIDTH = 0.7;

const CLASS_LETTERS: Readonly<Record<string, string>> = {
  adventurer: "A",
  duelist: "D",
  greenhorn: "G",
  soldier: "S",
  worker: "W",
};

/** The arrow keys go from player to player, row by row. */
const KEY_STEPS: Readonly<Record<string, -1 | 1>> = {
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -1,
};

/** The sectors, which stay the same for the whole battle. */
const Sectors = memo(({ map }: { map: FortMap }) => (
  <>
    <path
      className="stroke-foreground/35 fill-none stroke-[1.5]"
      d={sectorBorders(map, CELL_SIZE)}
      strokeLinecap="square"
    />
    {sectorLabels(map).map(({ room, text, x, y }) => (
      <text
        className="fill-muted-foreground font-medium"
        dominantBaseline="central"
        fontSize={Math.min(
          LABEL_SIZE,
          (room * CELL_SIZE) / (text.length * LETTER_WIDTH)
        )}
        key={`${x}-${y}`}
        textAnchor="middle"
        x={x * CELL_SIZE}
        y={y * CELL_SIZE}
      >
        {text}
      </text>
    ))}
  </>
));
Sectors.displayName = "Sectors";

const letterOf = ({ players }: OccupiedCell): string | undefined =>
  players.length > 1
    ? String(players.length)
    : CLASS_LETTERS[players[0].characterClass];

const Markers = memo(
  ({
    idPrefix,
    map,
    occupied,
    ownId,
  }: {
    idPrefix: string;
    map: FortMap;
    occupied: readonly OccupiedCell[];
    ownId: number | null;
  }) =>
    occupied.map((entry) => {
      const [player] = entry.players;
      return (
        <Marker
          idPrefix={idPrefix}
          isOwn={player.id === ownId}
          key={player.id}
          letter={letterOf(entry)}
          player={player}
          {...pointOf(map, entry.cell)}
        />
      );
    })
);
Markers.displayName = "Markers";

const PlayerDetails = ({
  isOwn,
  player,
  sector,
}: {
  isOwn: boolean;
  player: MapPlayer;
  sector: string | undefined;
}) => {
  const { characterClass, damage, health, isOnline, level, maxHealth, town } =
    player;
  const place = [
    SIDE_NAMES[player.side],
    ...(sector === undefined ? [] : [sector]),
    ...(isOnline === false ? ["Offline"] : []),
  ];
  const facts = [
    `${capitalize(characterClass)}, level ${level}`,
    `${gaugeText({ max: maxHealth, value: health })} health`,
    `${damage.min}–${damage.max} damage`,
    ...(town === null ? [] : [town]),
  ];
  return (
    <p>
      <span className="font-medium">
        {player.name}
        {isOwn ? " (you)" : null}
      </span>{" "}
      · {place.join(" · ")}
      <br />
      <span className="text-muted-foreground tabular-nums">
        {facts.join(" · ")}
      </span>
    </p>
  );
};

const LegendItem = ({
  children,
  idPrefix,
  isOwn = false,
  side,
}: {
  children: ReactNode;
  idPrefix: string;
  isOwn?: boolean;
  side: BattleSide;
}) => (
  <li className="flex items-center gap-1.5">
    <svg
      aria-hidden
      className="size-4"
      viewBox={`0 0 ${CELL_SIZE} ${CELL_SIZE}`}
    >
      <Marker
        idPrefix={idPrefix}
        isOwn={isOwn}
        player={{ health: 1, maxHealth: 1, side }}
      />
    </svg>
    {children}
  </li>
);

const Legend = ({
  idPrefix,
  ownSide,
  sides,
}: {
  idPrefix: string;
  /** `null` when the user isn't on the grid. */
  ownSide: BattleSide | null;
  sides: readonly BattleSide[];
}) => (
  <ul className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-xs">
    {sides.map((side) => (
      <LegendItem idPrefix={idPrefix} key={side} side={side}>
        {SIDE_NAMES[side]}
      </LegendItem>
    ))}
    {ownSide === null ? null : (
      <LegendItem idPrefix={idPrefix} isOwn side={ownSide}>
        You
      </LegendItem>
    )}
    <li>The fuller a marker, the more health</li>
    <li className="hidden @min-[612px]:block">
      {Object.entries(CLASS_LETTERS)
        .map(([name, letter]) => `${letter} ${name}`)
        .join(", ")}
    </li>
  </ul>
);

/** The cell under the pointer. */
const cellAt = (
  { height, width }: FortMap,
  { clientX, clientY, currentTarget }: MouseEvent
): number => {
  const box = currentTarget.getBoundingClientRect();
  const x = Math.floor(((clientX - box.left) / box.width) * width);
  const y = Math.floor(((clientY - box.top) / box.height) * height);
  return y * width + x;
};

/** The fort's grid with everyone on it, and the details of whoever is pointed at or picked. */
export const FortMapSection = ({
  map,
  ownId,
  players,
  sides,
}: {
  map: FortMap;
  /** The user's own player; `null` when unknown. */
  ownId: number | null;
  /** Those to show; the ones without a place on the grid are left out. */
  players: readonly MapPlayer[];
  /** The sides the game tells about. */
  sides: readonly BattleSide[];
}) => {
  const idPrefix = useId();
  const [pointedCell, setPointedCell] = useState<number | null>(null);
  // By player, not by cell: the selection follows them from round to round.
  const [pickedId, setPickedId] = useState<number | null>(null);
  const occupied = useMemo(
    () => occupiedCells(map, players, ownId),
    [map, ownId, players]
  );

  const picked = cellOfPlayer(occupied, pickedId);
  const shown = occupied.find(({ cell }) => cell === pointedCell) ?? picked;
  const shownPoint = shown === undefined ? null : pointOf(map, shown.cell);
  const own = cellOfPlayer(occupied, ownId)?.players[0];

  const pick = (entry: OccupiedCell | undefined): void => {
    setPickedId(entry?.players[0].id ?? null);
  };
  const onKeyDown = (event: KeyboardEvent): void => {
    const step = KEY_STEPS[event.key];
    if (step !== undefined) {
      event.preventDefault();
      setPointedCell(null);
      pick(stepFrom(occupied, picked, step));
    }
  };

  return (
    <Section title="Map">
      <div className="@container flex flex-col gap-2">
        <button
          aria-label="Map of the fort. Use the arrow keys to go from player to player."
          className="focus-visible:ring-ring block w-full cursor-default border outline-none focus-visible:ring-2"
          onClick={(event) => {
            // Enter and Space click too, but nowhere in particular.
            if (event.detail > 0) {
              const cell = cellAt(map, event);
              pick(occupied.find((entry) => entry.cell === cell));
            }
          }}
          onKeyDown={onKeyDown}
          onPointerLeave={() => {
            setPointedCell(null);
          }}
          onPointerMove={(event) => {
            setPointedCell(cellAt(map, event));
          }}
          type="button"
        >
          <svg
            aria-hidden
            className="block w-full"
            viewBox={`0 0 ${map.width * CELL_SIZE} ${map.height * CELL_SIZE}`}
          >
            <MarkerShapes idPrefix={idPrefix} />
            <Sectors map={map} />
            {shownPoint === null ? null : (
              <rect
                className="fill-foreground/20"
                height={CELL_SIZE * 2}
                rx={4}
                width={CELL_SIZE * 2}
                x={(shownPoint.x - 0.5) * CELL_SIZE}
                y={(shownPoint.y - 0.5) * CELL_SIZE}
              />
            )}
            <Markers
              idPrefix={idPrefix}
              map={map}
              occupied={occupied}
              ownId={ownId}
            />
          </svg>
        </button>
        {/* Always as high, so that the tables below don't jump. */}
        <output className="flex h-24 flex-col gap-1 overflow-y-auto border p-2 text-xs">
          {shown === undefined ? (
            <span className="text-muted-foreground">
              Point at a player to see who it is. Click to keep them here.
            </span>
          ) : (
            shown.players.map((player) => (
              <PlayerDetails
                isOwn={player.id === ownId}
                key={player.id}
                player={player}
                sector={map.labels[map.cells[shown.cell] ?? ""]}
              />
            ))
          )}
        </output>
        <Legend idPrefix={idPrefix} ownSide={own?.side ?? null} sides={sides} />
      </div>
    </Section>
  );
};
