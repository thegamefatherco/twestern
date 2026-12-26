import type { BattleSide } from "./battle.ts";
import type { MapPlayer } from "./map-layout.ts";

/** A cell's size in the drawing's own units; the drawing is then scaled to fit the panel. */
export const CELL_SIZE = 20;

const MARKER_SIZE = 16;
const MARKER_OFFSET = (CELL_SIZE - MARKER_SIZE) / 2;
const OUTLINE_GAP = 1.5;
const CENTER = MARKER_SIZE / 2;

/** The sides also have their own shape, so that color isn't the only difference. */
const SIDE_CLASSES: Readonly<Record<BattleSide, string>> = {
  attack: "text-side-attack",
  defense: "text-side-defense",
};

const Shape = ({
  className,
  grow = 0,
  side,
}: {
  className?: string;
  /** How much farther than the marker it reaches, on every side. */
  grow?: number;
  side: BattleSide;
}) =>
  side === "attack" ? (
    <rect
      className={className}
      height={MARKER_SIZE + grow * 2}
      rx={2}
      width={MARKER_SIZE + grow * 2}
      x={-grow}
      y={-grow}
    />
  ) : (
    <circle className={className} cx={CENTER} cy={CENTER} r={CENTER + grow} />
  );

const clipIdOf = (idPrefix: string, side: BattleSide): string =>
  `${idPrefix}-${side}`;

/** What the markers of a drawing cut their health to. Goes once in each `<svg>`. */
export const MarkerShapes = ({ idPrefix }: { idPrefix: string }) => (
  <defs>
    <clipPath id={clipIdOf(idPrefix, "attack")}>
      <Shape side="attack" />
    </clipPath>
    <clipPath id={clipIdOf(idPrefix, "defense")}>
      <Shape side="defense" />
    </clipPath>
  </defs>
);

/** One player on the grid: the shape and color of their side, filled as far as their health. */
export const Marker = ({
  idPrefix,
  isOwn,
  letter,
  player: { health, maxHealth, side },
  x = 0,
  y = 0,
}: {
  /** The same as for the drawing's `MarkerShapes`. */
  idPrefix: string;
  isOwn: boolean;
  /** Only shown where there is room for it. */
  letter?: string;
  player: Pick<MapPlayer, "health" | "maxHealth" | "side">;
  /** In cells. */
  x?: number;
  y?: number;
}) => {
  const share = maxHealth > 0 ? Math.min(1, health / maxHealth) : 0;
  return (
    <g
      className={SIDE_CLASSES[side]}
      transform={`translate(${x * CELL_SIZE + MARKER_OFFSET} ${y * CELL_SIZE + MARKER_OFFSET})`}
    >
      <Shape className="fill-background" side={side} />
      <Shape className="fill-current opacity-30" side={side} />
      <rect
        className="fill-current"
        clipPath={`url(#${clipIdOf(idPrefix, side)})`}
        height={MARKER_SIZE * share}
        width={MARKER_SIZE}
        y={MARKER_SIZE * (1 - share)}
      />
      {/* Keeps players in sight who have hardly any health left. */}
      <Shape className="fill-none stroke-current stroke-[1.5]" side={side} />
      {isOwn ? (
        <Shape
          className="stroke-foreground fill-none stroke-[2.5]"
          grow={OUTLINE_GAP}
          side={side}
        />
      ) : null}
      {letter === undefined ? null : (
        <text
          className="fill-foreground stroke-background hidden stroke-[3] text-[12px] font-bold [paint-order:stroke] @min-[612px]:block"
          dominantBaseline="central"
          textAnchor="middle"
          x={CENTER}
          y={CENTER}
        >
          {letter}
        </text>
      )}
    </g>
  );
};
