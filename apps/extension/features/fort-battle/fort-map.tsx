import { cn } from "@western/ui/lib/utils";
import { useId, useMemo, useState } from "react";
import type { KeyboardEvent, MouseEvent } from "react";

import { useStorageItem } from "@/core/use-storage-item";

import type { BattleSide, FortMap } from "./battle.ts";
import { HeatControls, HeatSwitch } from "./heat-controls.tsx";
import { HeatLegend } from "./heat-legend.tsx";
import { glowOf, heatOf } from "./heat.ts";
import {
  HIGHLIGHT_SCALE,
  Heat,
  HeldSectors,
  Markers,
  Moves,
  Sectors,
  Shots,
  Trail,
} from "./map-layers.tsx";
import type { DrawnShot } from "./map-layers.tsx";
import { cellOfPlayer, pointOf, stepFrom } from "./map-layout.ts";
import type { MapPlayer, OccupiedCell, ShotEnd } from "./map-layout.ts";
import { Legend } from "./map-legend.tsx";
import { CELL_SIZE, MARKER_SIZE, Marker, MarkerShapes } from "./map-marker.tsx";
import { MapSwitches } from "./map-switches.tsx";
import type { Move } from "./replay.ts";
import { fortHeatOptionsItem, fortMapOptionsItem, isOnMap } from "./storage.ts";
import { TrackingBar } from "./tracking.tsx";
import type { FortMapModel } from "./use-fort-map.ts";

const SWITCHES_BEFORE = ["hasLabels", "hasGrid"] as const;
const SWITCHES = [...SWITCHES_BEFORE, "hasMoves", "hasRoles"] as const;

/** The arrow keys go from player to player, row by row. */
const KEY_STEPS: Readonly<Record<string, -1 | 1>> = {
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -1,
};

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

const NO_MOVES: readonly Move[] = [];

/** The fort's grid with everyone on it. */
export const FortMapSection = <T extends MapPlayer>({
  model: {
    focus,
    hasStarted,
    heat,
    highlight,
    isFaded,
    map,
    moves = NO_MOVES,
    occupied,
    ofRow,
    owners,
    ownId,
    track,
    tracked,
  },
  sides,
}: {
  model: FortMapModel<T>;
  /** The sides the game tells about. */
  sides: readonly BattleSide[];
}) => {
  const idPrefix = useId();
  const options = useStorageItem(fortMapOptionsItem);
  const { pickOnMap, pickedId, setPointedCell } = highlight;
  const heatOptions = useStorageItem(fortHeatOptionsItem);
  /** The place under the pointer, also where nobody stands. */
  const [pointedPlace, setPointedPlace] = useState<number>();
  const pointedSector = map.cells[pointedPlace ?? -1];
  const totals = useMemo(
    () =>
      heat === undefined || heatOptions?.isOn !== true
        ? null
        : heatOf(map, heat, heatOptions),
    [heat, heatOptions, map]
  );
  const glow = useMemo(
    () => (totals === null ? null : glowOf(map, totals)),
    [map, totals]
  );
  const hasMoves = isOnMap(options, "hasMoves");
  const hasRoles = hasStarted && isOnMap(options, "hasRoles");
  const own = cellOfPlayer(occupied, ownId)?.players[0];
  const endOf = ({ cell, id, side }: T & { cell: number }): ShotEnd => ({
    cell,
    markerSize:
      MARKER_SIZE *
      (focus.large.some(({ players: [first] }) => first.id === id)
        ? HIGHLIGHT_SCALE
        : 1),
    side,
  });
  const shots = focus.shots.map(
    ({ action: shot, shooter, target }): DrawnShot => ({
      action: shot,
      shooter: endOf(shooter),
      target: endOf(target),
    })
  );
  const hasHeldSectors =
    hasStarted && (pointedSector !== undefined || ofRow !== undefined);
  const strongSector =
    ofRow === undefined ? pointedSector : map.cells[ofRow.cell ?? -1];

  const entryAt = (event: MouseEvent): OccupiedCell | undefined => {
    const cell = cellAt(map, event);
    return occupied.find((entry) => entry.cell === cell);
  };
  const onKeyDown = (event: KeyboardEvent): void => {
    const step = KEY_STEPS[event.key];
    if (step !== undefined) {
      event.preventDefault();
      setPointedCell(null);
      const next = stepFrom(occupied, cellOfPlayer(occupied, pickedId), step);
      pickOnMap(next?.players[0].id ?? null);
    }
  };

  const showMarker = (
    { cell, players: [player, ...others] }: OccupiedCell,
    scale: number
  ) => (
    <Marker
      count={others.length + 1}
      hasRole={hasRoles}
      idPrefix={idPrefix}
      isOwn={player.id === ownId}
      key={player.id}
      player={player}
      scale={scale}
      {...pointOf(map, cell)}
    />
  );

  return (
    <div className="@container/map flex h-full flex-col gap-2">
      <div className="flex min-h-7 flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <MapSwitches
          options={options}
          shown={hasStarted ? SWITCHES : SWITCHES_BEFORE}
        >
          {heat === undefined ? null : <HeatSwitch options={heatOptions} />}
        </MapSwitches>
        {tracked === undefined ? null : (
          <TrackingBar
            onStop={() => {
              highlight.setIsTracking(false);
            }}
            player={tracked}
          />
        )}
      </div>
      {totals === null || heatOptions === undefined ? null : (
        <HeatControls options={heatOptions} />
      )}
      {/* All of the map is always in view: next to its side it fits the room that is left, however wide it is. */}
      <div className="[--map-height:75dvh] group-data-[layout=wide]/layout:[container-type:size] group-data-[layout=wide]/layout:min-h-0 group-data-[layout=wide]/layout:flex-1 group-data-[layout=wide]/layout:[--map-height:100cqh]">
        <button
          aria-label="Map of the fort. Use the arrow keys to go from player to player."
          className="focus-visible:ring-ring mx-auto block w-full cursor-default border outline-none focus-visible:ring-2"
          onClick={(event) => {
            // Enter and Space click too, but nowhere in particular.
            if (event.detail > 0) {
              pickOnMap(entryAt(event)?.players[0].id ?? null);
            }
          }}
          onKeyDown={onKeyDown}
          onPointerLeave={() => {
            setPointedCell(null);
            setPointedPlace(undefined);
          }}
          onPointerMove={(event) => {
            setPointedCell(entryAt(event) ?? null);
            setPointedPlace(cellAt(map, event));
          }}
          style={{
            maxWidth: `calc(var(--map-height) * ${map.width / map.height})`,
          }}
          type="button"
        >
          <svg
            aria-hidden
            className="block w-full overflow-visible"
            viewBox={`0 0 ${map.width * CELL_SIZE} ${map.height * CELL_SIZE}`}
          >
            <MarkerShapes idPrefix={idPrefix} />
            {glow === null ? null : (
              <Heat glow={glow} idPrefix={idPrefix} map={map} />
            )}
            <Sectors
              hasGrid={isOnMap(options, "hasGrid")}
              hasHeat={glow !== null}
              hasLabels={isOnMap(options, "hasLabels")}
              map={map}
            />
            {hasHeldSectors ? (
              <HeldSectors map={map} owners={owners} pointed={strongSector} />
            ) : null}
            <g
              className={cn(
                "transition-opacity motion-reduce:transition-none",
                (isFaded || glow !== null) && "opacity-25"
              )}
            >
              {hasMoves ? <Moves map={map} moves={moves} /> : null}
              <Markers
                hasRoles={hasRoles}
                idPrefix={idPrefix}
                map={map}
                occupied={occupied}
                ownId={ownId}
              />
            </g>
            {tracked === undefined || !track ? null : (
              <Trail map={map} runs={track.trail} side={tracked.side} />
            )}
            {hasMoves ? (
              <Moves isHighlight map={map} moves={focus.moves} />
            ) : null}
            {focus.involved.map((entry) => showMarker(entry, 1))}
            {focus.large.map((entry) => showMarker(entry, HIGHLIGHT_SCALE))}
            <Shots map={map} shots={shots} />
          </svg>
        </button>
      </div>
      {totals === null || heatOptions === undefined ? null : (
        <HeatLegend
          cell={pointedPlace}
          map={map}
          measure={heatOptions.measure}
          totals={totals}
        />
      )}
      <Legend
        hasRoles={hasRoles}
        idPrefix={idPrefix}
        ownSide={own?.side ?? null}
        sides={sides}
      />
    </div>
  );
};
