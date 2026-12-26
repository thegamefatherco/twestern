import { capitalize } from "@western/ui/lib/text";
import { cn } from "@western/ui/lib/utils";
import { memo, useId, useMemo } from "react";
import type { KeyboardEvent, MouseEvent, ReactNode } from "react";

import { useStorageItem } from "@/core/use-storage-item";

import { ActionList } from "./action-list.tsx";
import { SIDE_NAMES, Section } from "./battle-parts.tsx";
import { BATTLE_SIDES } from "./battle.ts";
import type { BattleSide, FortMap } from "./battle.ts";
import { CLASS_ICON_URLS, ClassIcon } from "./game-icon.tsx";
import {
  cellOfPlayer,
  gridLines,
  moveArrows,
  occupiedCells,
  pointOf,
  sectorBorders,
  sectorLabels,
  sectorNameAt,
  stepFrom,
} from "./map-layout.ts";
import type { MapPlayer, OccupiedCell } from "./map-layout.ts";
import {
  CELL_SIZE,
  MARKER_SIZE,
  Marker,
  MarkerShapes,
  SIDE_CLASSES,
} from "./map-marker.tsx";
import { MapSwitches } from "./map-switches.tsx";
import { PlayerDetails } from "./player-details.tsx";
import type { PlayerColumn } from "./player-table.tsx";
import type { Move } from "./replay.ts";
import { playerIdsOf } from "./round-actions.ts";
import type { RoundAction } from "./round-actions.ts";
import { fortMapOptionsItem } from "./storage.ts";
import type { PlayerWarning } from "./summary.ts";
import type { Highlight } from "./use-highlight.ts";

const SWITCHES_BEFORE = ["hasLabels", "hasGrid"] as const;
const SWITCHES = [...SWITCHES_BEFORE, "hasMoves"] as const;

/** In the drawing's units, like the size of a cell. */
const LABEL_SIZE = 18;
/** How wide a bold letter is, as a share of its height. */
const LETTER_WIDTH = 0.7;

/** How much larger the marker is that stands out. */
const HIGHLIGHT_SCALE = 1.6;
/** The map is never higher than this share of the window, so that all of it is in view. */
const MAX_HEIGHT = "75dvh";

/** The arrow keys go from player to player, row by row. */
const KEY_STEPS: Readonly<Record<string, -1 | 1>> = {
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -1,
};

/** The grid and the sectors, which stay the same for the whole battle. */
const Sectors = memo(
  ({
    hasGrid,
    hasLabels,
    map,
  }: {
    hasGrid: boolean;
    hasLabels: boolean;
    map: FortMap;
  }) => (
    <>
      {hasGrid ? (
        <path
          className="stroke-foreground/12 fill-none"
          d={gridLines(map, CELL_SIZE)}
        />
      ) : null}
      <path
        className="stroke-foreground/45 fill-none stroke-[1.5]"
        d={sectorBorders(map, CELL_SIZE)}
        strokeLinecap="square"
      />
      {hasLabels
        ? sectorLabels(map).map(({ room, text, x, y }) => (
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
          ))
        : null}
    </>
  )
);
Sectors.displayName = "Sectors";

const MOVE_SIZES = { cellSize: CELL_SIZE, markerSize: MARKER_SIZE };
const HIGHLIGHT_MOVE_SIZES = {
  cellSize: CELL_SIZE,
  markerSize: MARKER_SIZE * HIGHLIGHT_SCALE,
};

/** From where to where players went in the round, under their markers. */
const Moves = memo(
  ({
    isHighlight = false,
    map,
    moves,
  }: {
    /** For the players who stand out. */
    isHighlight?: boolean;
    map: FortMap;
    moves: readonly Move[];
  }) =>
    BATTLE_SIDES.map((side) => {
      const path = moveArrows(
        map,
        moves.filter((move) => move.side === side),
        isHighlight ? HIGHLIGHT_MOVE_SIZES : MOVE_SIZES
      );
      return (
        <g
          className={cn("fill-none", SIDE_CLASSES[side])}
          key={side}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {/* Sets it apart from whatever is below. */}
          {isHighlight ? (
            <path className="stroke-background stroke-[6]" d={path} />
          ) : null}
          <path
            className={cn(
              "stroke-current",
              isHighlight ? "stroke-[3]" : "stroke-2 opacity-70"
            )}
            d={path}
          />
        </g>
      );
    })
);
Moves.displayName = "Moves";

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
          count={entry.players.length}
          isOwn={player.id === ownId}
          key={player.id}
          player={player}
          {...pointOf(map, entry.cell)}
        />
      );
    })
);
Markers.displayName = "Markers";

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
    {Object.keys(CLASS_ICON_URLS).map((name) => (
      <li
        className="hidden items-center gap-1 @min-[30rem]/map:flex"
        key={name}
      >
        <ClassIcon characterClass={name} isDecorative />
        {capitalize(name)}
      </li>
    ))}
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

/** Before a battle, nobody has moved or shot yet. */
const NO_ACTIONS: readonly RoundAction[] = [];
const NO_MOVES: readonly Move[] = [];

/** The fort's grid with everyone on it, and the details of whoever is pointed at or picked. */
export const FortMapSection = <T extends MapPlayer>({
  actions = NO_ACTIONS,
  columns,
  controls,
  everyone,
  highlight,
  map,
  moves,
  ownId,
  players,
  sides,
  warningsOf,
}: {
  /** What happened in the round. Keep the same array between renders. */
  actions?: readonly RoundAction[];
  /** Those of the table of the same players, for the details. */
  columns: readonly PlayerColumn<T>[];
  /** Goes right below the map. */
  controls?: ReactNode;
  /** Those the table can point at, including players who aren't on the map. Keep the same array between renders. */
  everyone: readonly T[];
  /** Shared with the table of the same players. */
  highlight: Highlight;
  map: FortMap;
  /** Left out before the battle. Keep the same array between renders. */
  moves?: readonly Move[];
  /** The user's own player; `null` when unknown. */
  ownId: number | null;
  /** Those to show; the ones without a place on the grid are left out. Keep the same array between renders. */
  players: readonly T[];
  /** The sides the game tells about. */
  sides: readonly BattleSide[];
  warningsOf: (player: T) => readonly PlayerWarning[];
}) => {
  const idPrefix = useId();
  const options = useStorageItem(fortMapOptionsItem);
  const {
    action,
    pickedId,
    pointedCell,
    rowId,
    setAction,
    setPickedId,
    setPointedCell,
  } = highlight;
  const occupied = useMemo(
    () => occupiedCells(map, players, ownId),
    [map, ownId, players]
  );
  const names = useMemo(
    () => new Map(everyone.map(({ id, name }) => [id, name])),
    [everyone]
  );

  /** Where an action's players are; for those who passed out in the round, where they fell. */
  const entriesOf = (pointedAction: RoundAction): OccupiedCell<T>[] =>
    playerIdsOf(pointedAction)
      .flatMap((playerId) => {
        const entry = cellOfPlayer(occupied, playerId);
        return entry === undefined
          ? occupiedCells(
              map,
              everyone.filter(({ id }) => id === playerId),
              ownId
            )
          : [entry];
      })
      // Someone may have moved to the cell of whoever passed out, and goes on top.
      .toSorted((a, b) => a.players[0].health - b.players[0].health);

  const picked = cellOfPlayer(occupied, pickedId);
  // Looked up again: the players may have moved since they were pointed at.
  const pointed = cellOfPlayer(occupied, pointedCell?.players[0].id ?? null);
  // Whoever passed out has a row in the table, but no marker on the map.
  const ofRow = everyone.find(({ id }) => id === rowId);
  const shown =
    ofRow === undefined
      ? (pointed ?? picked)
      : cellOfPlayer(occupied, ofRow.id);
  const detailed: readonly T[] =
    ofRow === undefined ? (shown?.players ?? []) : [ofRow];
  const own = cellOfPlayer(occupied, ownId)?.players[0];

  // The details don't follow the action: the list would change under the pointer.
  const highlighted: readonly OccupiedCell[] =
    action === null
      ? [shown].filter((entry) => entry !== undefined)
      : entriesOf(action);
  const highlightedMoves =
    action === null
      ? (moves ?? NO_MOVES).filter(({ playerId }) =>
          shown?.players.some(({ id }) => id === playerId)
        )
      : action.type === "move"
        ? [action.move]
        : NO_MOVES;
  // Among many markers, the one from the table or the list is hard to find: the others step back.
  const isFaded =
    highlighted.length > 0 && (ofRow !== undefined || action !== null);

  const pick = (entry: OccupiedCell | undefined): void => {
    setPickedId(entry?.players[0].id ?? null);
  };
  const entryAt = (event: MouseEvent): OccupiedCell | undefined => {
    const cell = cellAt(map, event);
    return occupied.find((entry) => entry.cell === cell);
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
      <div className="@container/map flex flex-col gap-2">
        <MapSwitches
          options={options}
          shown={moves === undefined ? SWITCHES_BEFORE : SWITCHES}
        />
        <button
          aria-label="Map of the fort. Use the arrow keys to go from player to player."
          className="focus-visible:ring-ring mx-auto block w-full cursor-default border outline-none focus-visible:ring-2"
          onClick={(event) => {
            // Enter and Space click too, but nowhere in particular.
            if (event.detail > 0) {
              pick(entryAt(event));
            }
          }}
          onKeyDown={onKeyDown}
          onPointerLeave={() => {
            setPointedCell(null);
          }}
          onPointerMove={(event) => {
            setPointedCell(entryAt(event) ?? null);
          }}
          style={{
            maxWidth: `calc(${MAX_HEIGHT} * ${map.width / map.height})`,
          }}
          type="button"
        >
          <svg
            aria-hidden
            className="block w-full overflow-visible"
            viewBox={`0 0 ${map.width * CELL_SIZE} ${map.height * CELL_SIZE}`}
          >
            <MarkerShapes idPrefix={idPrefix} />
            <Sectors
              hasGrid={options?.hasGrid === true}
              hasLabels={options?.hasLabels === true}
              map={map}
            />
            <g
              className={cn(
                "transition-opacity motion-reduce:transition-none",
                isFaded && "opacity-25"
              )}
            >
              {options?.hasMoves === true ? (
                <Moves map={map} moves={moves ?? NO_MOVES} />
              ) : null}
              <Markers
                idPrefix={idPrefix}
                map={map}
                occupied={occupied}
                ownId={ownId}
              />
            </g>
            {options?.hasMoves === true ? (
              <Moves isHighlight map={map} moves={highlightedMoves} />
            ) : null}
            {highlighted.map(({ cell, players: [player, ...others] }) => (
              <Marker
                count={others.length + 1}
                idPrefix={idPrefix}
                isOwn={player.id === ownId}
                key={player.id}
                player={player}
                scale={HIGHLIGHT_SCALE}
                {...pointOf(map, cell)}
              />
            ))}
          </svg>
        </button>
        {controls}
        {/* Always as high, so that what is below doesn't jump. */}
        <div className="flex h-56 flex-col gap-1.5 border p-2 text-xs @min-[30rem]/map:h-44 dark:scheme-dark">
          <output className="flex flex-col gap-3 overflow-y-auto">
            {detailed.length === 0 ? (
              <span className="text-muted-foreground">
                Point at a player on the map or in the table to see who it is.
                Click one on the map to keep them here.
              </span>
            ) : (
              detailed.map((player) => (
                <PlayerDetails
                  columns={columns}
                  isOwn={player.id === ownId}
                  key={player.id}
                  player={player}
                  sector={sectorNameAt(map, player.cell)}
                  warnings={warningsOf(player)}
                >
                  <ActionList
                    actions={actions}
                    map={map}
                    names={names}
                    onPoint={setAction}
                    playerId={player.id}
                  />
                </PlayerDetails>
              ))
            )}
          </output>
          {/* Not in the output: a screen reader would read all of it out after every round. */}
          {detailed.length === 0 ? (
            <div className="min-h-0 flex-1 overflow-y-auto">
              <ActionList
                actions={actions}
                map={map}
                names={names}
                onPoint={setAction}
                playerId={null}
              />
            </div>
          ) : null}
        </div>
        <Legend idPrefix={idPrefix} ownSide={own?.side ?? null} sides={sides} />
      </div>
    </Section>
  );
};
