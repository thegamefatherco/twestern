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
