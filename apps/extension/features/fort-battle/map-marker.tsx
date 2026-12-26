import type { BattleSide } from "./battle.ts";
import { CLASS_ICON_URLS } from "./game-icon.tsx";
import type { MapPlayer } from "./map-layout.ts";

/** A cell's size in the drawing's own units; the drawing is then scaled to fit the panel. */
export const CELL_SIZE = 20;

/** Without the outline, in the same units. */
export const MARKER_SIZE = 16;
const MARKER_OFFSET = (CELL_SIZE - MARKER_SIZE) / 2;
const OUTLINE_GAP = 1.5;
const CENTER = MARKER_SIZE / 2;
/** Smaller than the marker, so that the health stays in sight around it. */
const ICON_SIZE = 12;
const ICON_OFFSET = (MARKER_SIZE - ICON_SIZE) / 2;

/** The sides also have their own shape, so that color isn't the only difference. */
export const SIDE_CLASSES: Readonly<Record<BattleSide, string>> = {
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
  count = 1,
  idPrefix,
  isOwn,
  player: { characterClass, health, maxHealth, side },
  scale = 1,
  x = 0,
  y = 0,
}: {
  /** How many players share the cell. More than one are shown as a number instead of an icon. */
  count?: number;
  /** The same as for the drawing's `MarkerShapes`. */
  idPrefix: string;
  isOwn: boolean;
  /** Left without a class in the legend, where the marker stands for a side. */
  player: Partial<Pick<MapPlayer, "characterClass">> &
    Pick<MapPlayer, "health" | "maxHealth" | "side">;
  /** Grows around its middle. */
  scale?: number;
  /** In cells. */
  x?: number;
  y?: number;
}) => {
  const share = maxHealth > 0 ? Math.min(1, health / maxHealth) : 0;
  const iconUrl =
    characterClass === undefined ? undefined : CLASS_ICON_URLS[characterClass];
  const shift = MARKER_OFFSET + CENTER * (1 - scale);
  return (
    <g
      className={SIDE_CLASSES[side]}
      transform={`translate(${x * CELL_SIZE + shift} ${y * CELL_SIZE + shift}) scale(${scale})`}
    >
      <Shape className="fill-background" side={side} />
      {/* Pale enough for the dark icons on top; the outline carries the side's color. */}
      <Shape className="fill-current opacity-15" side={side} />
      <rect
        className="fill-current opacity-55"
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
      {/* Either is only shown where there is room for it. */}
      {iconUrl === undefined || count > 1 ? null : (
        <image
          className="hidden @min-[30rem]/map:block"
          height={ICON_SIZE}
          href={iconUrl}
          width={ICON_SIZE}
          x={ICON_OFFSET}
          y={ICON_OFFSET}
        />
      )}
      {count === 1 ? null : (
        <text
          className="fill-foreground stroke-background hidden stroke-[3] text-[12px] font-bold [paint-order:stroke] @min-[30rem]/map:block"
          dominantBaseline="central"
          textAnchor="middle"
          x={CENTER}
          y={CENTER}
        >
          {count}
        </text>
      )}
    </g>
  );
};
