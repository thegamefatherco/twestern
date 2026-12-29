import { lazy } from "react";

import type { Tool } from "./types.ts";

/** The side panel's tool menu, in order; the first one opens by default. Tools load on demand. */
export const TOOLS: readonly [Tool, ...Tool[]] = [
  {
    component: lazy(async () => {
      const { PlayerTool } = await import("./player/tool.tsx");
      return { default: PlayerTool };
    }),
    description: "Your character on the server in this tab.",
    id: "player",
    label: "Player",
  },
  {
    component: lazy(async () => {
      const { TasksTool } = await import("./tasks/tool.tsx");
      return { default: TasksTool };
    }),
    description: "Your task queue and each job's motivation.",
    id: "tasks",
    label: "Tasks",
  },
  {
    component: lazy(async () => {
      const { FortBattleTool } = await import("./fort-battle/tool.tsx");
      return { default: FortBattleTool };
    }),
    description: "Both sides of the fort battle you have open.",
    id: "fort-battle",
    label: "Fort battle",
  },
  {
    component: lazy(async () => {
      const { ItemsTool } = await import("./items/tool.tsx");
      return { default: ItemsTool };
    }),
    description: "The best outfit for your stats or a fort battle.",
    id: "items",
    label: "Items",
  },
  {
    component: lazy(async () => {
      const { ShopTool } = await import("./shop/tool.tsx");
      return { default: ShopTool };
    }),
    description: "Buy many of one item from the Union Pacific shop.",
    id: "shop",
    label: "Shop",
  },
  {
    component: lazy(async () => {
      const { AlertsTool } = await import("./alerts/tool.tsx");
      return { default: AlertsTool };
    }),
    description: "Notifications about your queue, fort battles, cash and more.",
    id: "alerts",
    label: "Alerts",
  },
  {
    component: lazy(async () => {
      const { SettingsTool } = await import("./settings/tool.tsx");
      return { default: SettingsTool };
    }),
    description: "Switches for the extension, such as blocking telemetry.",
    id: "settings",
    label: "Settings",
  },
];

const [DEFAULT_TOOL] = TOOLS;

/** The tool with an id, or the default one for an unknown or missing id. */
export const toolById = (id: string | null | undefined): Tool =>
  TOOLS.find((tool) => tool.id === id) ?? DEFAULT_TOOL;
