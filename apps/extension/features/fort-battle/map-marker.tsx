import type { BattleSide } from "./battle.ts";
import type { MapPlayer } from "./map-layout.ts";
import { ROLE_ICONS } from "./role-icon.tsx";
import { PLAYER_ROLES } from "./roles.ts";
import type { PlayerRole } from "./roles.ts";

/** A cell's size in the drawing's own units; the drawing is then scaled to fit the panel. */
export const CELL_SIZE = 20;

/** Without the outline, in the same units. */
export const MARKER_SIZE = 16;
const MARKER_OFFSET = (CELL_SIZE - MARKER_SIZE) / 2;
const OUTLINE_GAP = 1.5;
const CENTER = MARKER_SIZE / 2;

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

const roleIdOf = (idPrefix: string, role: PlayerRole): string =>
  `${idPrefix}-role-${role}`;

/** In the drawing's units, like the marker it is in the middle of. */
const ROLE_SIZE = 11;
const ROLE_OFFSET = (MARKER_SIZE - ROLE_SIZE) / 2;

const RoleShape = ({ role }: { role: PlayerRole }) => {
  const Icon = ROLE_ICONS[role];
  return (
    <Icon
      size={ROLE_SIZE}
      // In the icon's own units, of which it is 256 wide.
      strokeWidth={48}
      weight="fill"
      x={ROLE_OFFSET}
      y={ROLE_OFFSET}
    />
  );
};

/** What the markers of a drawing are made from. Goes once on the page for each `idPrefix`. */
export const MarkerShapes = ({ idPrefix }: { idPrefix: string }) => (
  <defs>
    <clipPath id={clipIdOf(idPrefix, "attack")}>
      <Shape side="attack" />
    </clipPath>
    <clipPath id={clipIdOf(idPrefix, "defense")}>
      <Shape side="defense" />
    </clipPath>
    {PLAYER_ROLES.map((role) => (
      <g id={roleIdOf(idPrefix, role)} key={role}>
        <RoleShape role={role} />
      </g>
    ))}
  </defs>
);

/** One player on the grid: the shape and color of their side, filled as far as their health. */
export const Marker = ({
  count = 1,
  hasRole = false,
  idPrefix,
  isOwn,
  player: { health, maxHealth, role = null, side },
  scale = 1,
  x = 0,
  y = 0,
}: {
  /** How many players share the cell. More than one are shown as a number. */
  count?: number;
  /** Whether to show what the player stands out as, where there is room for it. */
  hasRole?: boolean;
  /** The same as for the drawing's `MarkerShapes`. */
  idPrefix: string;
  isOwn: boolean;
  player: Pick<MapPlayer, "health" | "maxHealth" | "role" | "side">;
  /** Grows around its middle. */
  scale?: number;
  /** In cells. */
  x?: number;
  y?: number;
}) => {
  const share = maxHealth > 0 ? Math.min(1, health / maxHealth) : 0;
  const shift = MARKER_OFFSET + CENTER * (1 - scale);
  return (
    <g
      className={SIDE_CLASSES[side]}
      transform={`translate(${x * CELL_SIZE + shift} ${y * CELL_SIZE + shift}) scale(${scale})`}
    >
      <Shape className="fill-background" side={side} />
      {/* The empty part, pale enough to tell from the health; the outline carries the side's color. */}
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
      {hasRole && role !== null ? (
        <use
          className="text-foreground stroke-background hidden [paint-order:stroke] @min-[30rem]/map:block"
          href={`#${roleIdOf(idPrefix, role)}`}
        />
      ) : null}
      {/* Only shown where there is room for it. */}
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
