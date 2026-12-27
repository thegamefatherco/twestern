import { FireIcon } from "@phosphor-icons/react/Fire";
import { ShieldIcon } from "@phosphor-icons/react/Shield";
import { StarIcon } from "@phosphor-icons/react/Star";
import { cn } from "@western/ui/lib/utils";

import type { PlayerRole } from "./roles.ts";

export const ROLE_NAMES: Readonly<Record<PlayerRole, string>> = {
  both: "All-rounder",
  damage: "Damage dealer",
  tank: "Tank",
};

const ROLE_TEXTS: Readonly<Record<PlayerRole, string>> = {
  both: "All-rounder: in the top third as a tank and in damage dealt",
  damage: "Damage dealer: in the top third in damage dealt",
  tank: "Tank: in the top third in health and damage taken",
};

/** Also for the map, which draws them into its own picture. */
export const ROLE_ICONS = {
  both: StarIcon,
  damage: FireIcon,
  tank: ShieldIcon,
} as const satisfies Readonly<Record<PlayerRole, unknown>>;

/** What a player stands out as. */
export const RoleIcon = ({
  className,
  role,
}: {
  className?: string;
  role: PlayerRole;
}) => {
  const Icon = ROLE_ICONS[role];
  return (
    <span
      aria-label={ROLE_NAMES[role]}
      className="shrink-0"
      role="img"
      title={ROLE_TEXTS[role]}
    >
      <Icon aria-hidden className={cn("size-3.5", className)} weight="fill" />
    </span>
  );
};

/** The same with its name, for where there is room. */
export const RoleLabel = ({ role }: { role: PlayerRole }) => {
  const Icon = ROLE_ICONS[role];
  return (
    <span
      className="bg-muted flex shrink-0 items-center gap-1 px-1.5 py-0.5 font-medium"
      title={ROLE_TEXTS[role]}
    >
      <Icon aria-hidden className="size-3.5" weight="fill" />
      {ROLE_NAMES[role]}
    </span>
  );
};
