import {
  Bed,
  RectangleEllipsis,
  Beef,
  Crosshair,
  Footprints,
  Gem,
  Hammer,
  HatGlasses,
  Package,
  PawPrint,
  Pickaxe,
  Shirt,
  Swords,
  Wheat,
  createLucideIcon,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

/** Stands in for the game's pictures, which belong to InnoGames. */
const toDataUrl = (icon: LucideIcon, color: string): string => {
  const svg = renderToStaticMarkup(
    createElement(icon, { color, size: 48, strokeWidth: 1.5 })
  );
  return `data:image/svg+xml;base64,${btoa(svg)}`;
};

/** Lucide has none. */
const Trousers = createLucideIcon("trousers", [
  ["path", { d: "M7 3h10l2 18h-5l-2-11-2 11H5z", key: "outline" }],
  ["path", { d: "M6.7 7h10.6", key: "waist" }],
]);

const BRASS = "#d6a75c";
const SAGE = "#8fb39a";

export const ICONS = {
  animal: toDataUrl(PawPrint, BRASS),
  belt: toDataUrl(RectangleEllipsis, BRASS),
  body: toDataUrl(Shirt, BRASS),
  build: toDataUrl(Hammer, SAGE),
  dig: toDataUrl(Pickaxe, SAGE),
  foot: toDataUrl(Footprints, BRASS),
  food: toDataUrl(Beef, BRASS),
  harvest: toDataUrl(Wheat, SAGE),
  head: toDataUrl(HatGlasses, BRASS),
  left_arm: toDataUrl(Crosshair, BRASS),
  neck: toDataUrl(Gem, BRASS),
  pants: toDataUrl(Trousers, BRASS),
  right_arm: toDataUrl(Swords, BRASS),
  sleep: toDataUrl(Bed, SAGE),
  yield: toDataUrl(Package, BRASS),
} as const;
