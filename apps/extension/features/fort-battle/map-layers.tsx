/** What the map of a fort is drawn from, one layer above the other. */
import { formatCompact } from "@western/ui/lib/text";
import { cn } from "@western/ui/lib/utils";
import { memo } from "react";

import { crowdedCells } from "../fort-team/team-moves.ts";
import type { TeamMoves } from "../fort-team/team-moves.ts";
import { BATTLE_SIDES } from "./battle.ts";
import type { BattleSide, FortMap, MapPoint } from "./battle.ts";
import {
  gridLines,
  innerBorders,
  moveArrows,
  nextMoveArrows,
  pointOf,
  sectorBorders,
  sectorLabels,
  shotLine,
  trailPath,
} from "./map-layout.ts";
import type { OccupiedCell, ShotEnd } from "./map-layout.ts";
import { CELL_SIZE, MARKER_SIZE, Marker, SIDE_CLASSES } from "./map-marker.tsx";
import type { Move } from "./replay.ts";
import { shotKindOf } from "./round-actions.ts";
import type { ShotAction, ShotKind } from "./round-actions.ts";

/** In the drawing's units, like the size of a cell. */
const LABEL_SIZE = 18;
/** How wide a bold letter is, as a share of its height. */
const LETTER_WIDTH = 0.7;

/** How much larger the marker is that stands out. */
export const HIGHLIGHT_SCALE = 1.6;

/** The grid and the sectors, which stay the same for the whole battle. */
export const Sectors = memo(
  ({
    hasGrid,
    hasHeat,
    hasLabels,
    map,
  }: {
    hasGrid: boolean;
    /** Whether the names have to stand out from the heatmap below them. */
    hasHeat: boolean;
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
              className={cn(
                "font-medium",
                hasHeat ? "fill-foreground" : "fill-muted-foreground"
              )}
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

/** The hottest place still lets the sector's name through. */
export const MAX_HEAT_OPACITY = 0.8;
/** Hides the edges of the cells; the heat is already spread out. */
const HEAT_BLUR = CELL_SIZE * 0.4;
/** Too pale to see. */
const MIN_GLOW = 0.02;

/** Where most of it happened, under everything else. */
export const Heat = memo(
  ({
    glow,
    idPrefix,
    map,
  }: {
    /** How hot each cell is, from 0 to 1. */
    glow: readonly number[];
    idPrefix: string;
    map: FortMap;
  }) => {
    const clipId = `${idPrefix}-heat-clip`;
    const blurId = `${idPrefix}-heat-blur`;
    const size = {
      height: map.height * CELL_SIZE,
      width: map.width * CELL_SIZE,
    };
    return (
      <>
        <defs>
          <clipPath id={clipId}>
            <rect {...size} />
          </clipPath>
          <filter
            filterUnits="userSpaceOnUse"
            id={blurId}
            x={0}
            y={0}
            {...size}
          >
            <feGaussianBlur stdDeviation={HEAT_BLUR} />
          </filter>
        </defs>
        <g clipPath={`url(#${clipId})`} opacity={MAX_HEAT_OPACITY}>
          <g className="fill-heat" filter={`url(#${blurId})`}>
            {glow.map((value, cell) => {
              const { x, y } = pointOf(map, cell);
              return value < MIN_GLOW ? null : (
                <rect
                  fillOpacity={value.toFixed(2)}
                  height={CELL_SIZE}
                  // A cell is always in the same place.
                  key={`${x}-${y}`}
                  width={CELL_SIZE}
                  x={x * CELL_SIZE}
                  y={y * CELL_SIZE}
                />
              );
            })}
          </g>
        </g>
      </>
    );
  }
);
Heat.displayName = "Heat";

const MOVE_SIZES = { cellSize: CELL_SIZE, markerSize: MARKER_SIZE };
const HIGHLIGHT_MOVE_SIZES = {
  cellSize: CELL_SIZE,
  markerSize: MARKER_SIZE * HIGHLIGHT_SCALE,
};

/** From where to where players went in the round, under their markers. */
export const Moves = memo(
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

/** Told apart from the moves of the last round, which are solid, and from each other. */
export const MOVE_DASHES = "5 5";
export const PLAN_DASHES = "0.5 5";
/** Around the cell a leader wants someone to go to. */
const PLAN_RING = CELL_SIZE * 0.4;

/** Arrows that aren't true yet. */
const NextArrows = ({
  className,
  dashes,
  isHighlight,
  map,
  moves,
}: {
  className: string;
  dashes: string;
  isHighlight: boolean;
  map: FortMap;
  moves: readonly Move[];
}) => {
  const { head, line } = nextMoveArrows(map, moves, CELL_SIZE);
  return (
    <g
      className={cn("fill-none", className)}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* Sets it apart from whatever is below. */}
      {isHighlight ? (
        <path className="stroke-background stroke-[6]" d={line + head} />
      ) : null}
      <g
        className={cn(
          "stroke-current",
          isHighlight ? "stroke-[3]" : "stroke-2"
        )}
      >
        <path d={line} strokeDasharray={dashes} />
        <path d={head} />
      </g>
    </g>
  );
};

/** Where the team is about to go by their own choice, and where its leaders want them. */
export const NextMoves = memo(
  ({
    isHighlight = false,
    map,
    side,
    team: { moves, plans },
  }: {
    /** For the players who stand out. */
    isHighlight?: boolean;
    map: FortMap;
    side: BattleSide;
    team: TeamMoves;
  }) => (
    <g className="pointer-events-none">
      <NextArrows
        className={SIDE_CLASSES[side]}
        dashes={MOVE_DASHES}
        isHighlight={isHighlight}
        map={map}
        moves={moves.map((move) => ({ ...move, side }))}
      />
      <NextArrows
        className="text-foreground"
        dashes={PLAN_DASHES}
        isHighlight={isHighlight}
        map={map}
        moves={plans.flatMap(({ from, playerId, to }) =>
          from === null ? [] : [{ from, playerId, side, to }]
        )}
      />
      {plans.map(({ playerId, to }) => {
        const { x, y } = pointOf(map, to);
        return (
          <circle
            className={cn(
              "stroke-foreground fill-none",
              isHighlight ? "stroke-[2.5]" : "stroke-[1.5]"
            )}
            cx={(x + 0.5) * CELL_SIZE}
            cy={(y + 0.5) * CELL_SIZE}
            key={playerId}
            r={PLAN_RING}
          />
        );
      })}
    </g>
  )
);
NextMoves.displayName = "NextMoves";

/** How many go to the same cell, although it only has room for one. */
export const CrowdedCells = memo(
  ({ map, moves }: { map: FortMap; moves: TeamMoves["moves"] }) =>
    [...crowdedCells(moves)].map(([cell, count]) => {
      const { x, y } = pointOf(map, cell);
      return (
        <text
          className="fill-foreground stroke-background hidden stroke-[4] text-[14px] font-bold [paint-order:stroke] @min-[30rem]/map:block"
          dominantBaseline="central"
          key={cell}
          textAnchor="middle"
          x={(x + 1) * CELL_SIZE}
          y={y * CELL_SIZE}
        >
          {count}
        </text>
      );
    })
);
CrowdedCells.displayName = "CrowdedCells";

const HELD_BORDER = { cellSize: CELL_SIZE, thickness: 3 };
const POINTED_BORDER = { cellSize: CELL_SIZE, thickness: 5 };

/** Which sectors each side holds. The other side can't enter those. */
export const HeldSectors = memo(
  ({
    map,
    owners,
    pointed,
  }: {
    map: FortMap;
    owners: ReadonlyMap<string, BattleSide>;
    /** Stands out from the others. */
    pointed: string | undefined;
  }) => (
    <g className="pointer-events-none">
      {BATTLE_SIDES.map((side) => {
        const held = [...owners]
          .filter(([sector, owner]) => owner === side && sector !== pointed)
          .map(([sector]) => sector);
        return (
          <path
            className={cn("fill-current opacity-40", SIDE_CLASSES[side])}
            d={innerBorders(map, new Set(held), HELD_BORDER)}
            key={side}
          />
        );
      })}
      {pointed !== undefined && owners.has(pointed) ? (
        <path
          className={cn(
            "fill-current opacity-75",
            SIDE_CLASSES[owners.get(pointed) ?? "attack"]
          )}
          d={innerBorders(map, new Set([pointed]), POINTED_BORDER)}
        />
      ) : null}
    </g>
  )
);
HeldSectors.displayName = "HeldSectors";

const TRAIL_DOT = 2.5;

/** The way a player went until now, with a dot on every cell they stopped at. */
export const Trail = ({
  map,
  runs,
  side,
}: {
  map: FortMap;
  runs: readonly (readonly number[])[];
  side: BattleSide;
}) => (
  <g className={cn("opacity-80", SIDE_CLASSES[side])}>
    <path
      className="fill-none stroke-current stroke-2"
      d={trailPath(map, runs, CELL_SIZE)}
      strokeDasharray="1 4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {[...new Set(runs.flat())].map((cell) => {
      const { x, y } = pointOf(map, cell);
      return (
        <circle
          className="fill-current"
          cx={(x + 0.5) * CELL_SIZE}
          cy={(y + 0.5) * CELL_SIZE}
          key={cell}
          r={TRAIL_DOT}
        />
      );
    })}
  </g>
);

/** A shot between two markers. */
export interface DrawnShot {
  action: ShotAction;
  shooter: ShotEnd;
  target: ShotEnd;
}

const shotText = (kind: ShotKind, damage: number | null): string => {
  switch (kind) {
    case "miss": {
      return "Miss";
    }
    case "knockout": {
      return `KO ${formatCompact(damage ?? 0)}`;
    }
    case "hit": {
      return formatCompact(damage ?? 0);
    }
    default: {
      const unhandled: never = kind;
      throw new Error(`Unhandled shot: ${String(unhandled)}`);
    }
  }
};

const SIGN_SIZE = 5;
const CROSS = `M${-SIGN_SIZE} ${-SIGN_SIZE}L${SIGN_SIZE} ${SIGN_SIZE}M${SIGN_SIZE} ${-SIGN_SIZE}L${-SIGN_SIZE} ${SIGN_SIZE}`;
/** How far above the line its text is. */
const TEXT_SHIFT = 10;

/** A dot for a hit, a cross for a miss, and both for a knockout: also told apart without color. */
const ShotSign = ({ at, kind }: { at: MapPoint; kind: ShotKind }) => (
  <g strokeLinecap="round" transform={`translate(${at.x} ${at.y})`}>
    {kind === "miss" ? (
      <>
        <path className="stroke-background stroke-[6]" d={CROSS} />
        <path className="stroke-current stroke-[2.5]" d={CROSS} />
      </>
    ) : (
      <circle
        className="stroke-background fill-current stroke-[1.5]"
        r={kind === "knockout" ? SIGN_SIZE * 1.6 : SIGN_SIZE}
      />
    )}
    {kind === "knockout" ? (
      <path
        className="stroke-background stroke-[2.5]"
        d={CROSS}
        transform="scale(0.8)"
      />
    ) : null}
  </g>
);

/** Who shot at whom, and what came of it: solid for a hit, dashed for a miss. */
export const Shots = ({
  map,
  shots,
}: {
  map: FortMap;
  shots: readonly DrawnShot[];
}) =>
  shots.map(({ action, shooter, target }) => {
    const { end, middle, start } = shotLine(map, shooter, target, CELL_SIZE);
    const kind = shotKindOf(action);
    const line = { x1: start.x, x2: end.x, y1: start.y, y2: end.y };
    return (
      <g
        className={cn("fill-none", SIDE_CLASSES[shooter.side])}
        key={`${action.shooterId}-${action.targetId}`}
        strokeLinecap="round"
      >
        <line className="stroke-background stroke-[5]" {...line} />
        <line
          className="stroke-current stroke-[2.5]"
          strokeDasharray={kind === "miss" ? "3 6" : undefined}
          {...line}
        />
        <ShotSign at={end} kind={kind} />
        <text
          className="fill-foreground stroke-background hidden stroke-[4] text-[14px] font-bold [paint-order:stroke] @min-[30rem]/map:block"
          dominantBaseline="central"
          textAnchor="middle"
          x={middle.x}
          y={middle.y - TEXT_SHIFT}
        >
          {shotText(kind, action.damage)}
        </text>
      </g>
    );
  });

/** Everyone on the grid. */
export const Markers = memo(
  ({
    hasRoles,
    idPrefix,
    map,
    occupied,
    ownId,
  }: {
    hasRoles: boolean;
    idPrefix: string;
    map: FortMap;
    occupied: readonly OccupiedCell[];
    ownId: number | null;
  }) =>
    occupied.map((entry) => {
      const [player] = entry.players;
      return (
        <Marker
          hasRole={hasRoles}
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
