import { capitalize } from "@western/ui/lib/text";
import { cn } from "@western/ui/lib/utils";

import type { BattleSide } from "./battle.ts";
import adventurerUrl from "./icons/adventurer.png";
import attackUrl from "./icons/attack.png";
import defenseUrl from "./icons/defense.png";
import duelistUrl from "./icons/duelist.png";
import greenhornUrl from "./icons/greenhorn.png";
import leadershipUrl from "./icons/leadership.png";
import soldierUrl from "./icons/soldier.png";
import workerUrl from "./icons/worker.png";

/** By the game's key; the game has no other classes. */
export const CLASS_ICON_URLS: Readonly<Record<string, string>> = {
  adventurer: adventurerUrl,
  duelist: duelistUrl,
  greenhorn: greenhornUrl,
  soldier: soldierUrl,
  worker: workerUrl,
};

const SIDE_ICONS: Readonly<Record<BattleSide, { name: string; url: string }>> =
  {
    attack: { name: "Attacker", url: attackUrl },
    defense: { name: "Defender", url: defenseUrl },
  };

/** One of the game's own small pictures. */
const GameIcon = ({
  className,
  label,
  url,
}: {
  className?: string;
  /** Empty when the same words are next to it. */
  label: string;
  url: string;
}) => (
  <img
    alt={label}
    className={cn("size-4 shrink-0 object-contain", className)}
    src={url}
    title={label === "" ? undefined : label}
  />
);

interface IconProps {
  className?: string;
  /** When the same words are next to it. */
  isDecorative?: boolean;
}

export const SideIcon = ({
  className,
  isDecorative = false,
  side,
}: IconProps & { side: BattleSide }) => {
  const { name, url } = SIDE_ICONS[side];
  return (
    // As wide as the picture of the axes, which is too thin to see when it is any smaller.
    <GameIcon
      className={cn("size-4.5", className)}
      label={isDecorative ? "" : name}
      url={url}
    />
  );
};

/** Nothing for a class the game added after this was written. */
export const ClassIcon = ({
  characterClass,
  className,
  isDecorative = false,
}: IconProps & { characterClass: string }) => {
  const url = CLASS_ICON_URLS[characterClass];
  return url === undefined ? null : (
    <GameIcon
      className={className}
      label={isDecorative ? "" : capitalize(characterClass)}
      url={url}
    />
  );
};

/** For next to or in place of the word "Leadership", which has to be said elsewhere. */
export const LeadershipIcon = () => <GameIcon label="" url={leadershipUrl} />;
