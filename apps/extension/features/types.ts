import type { ComponentType, LazyExoticComponent } from "react";

import type { GameCallHandler } from "../core/game-calls.ts";
import type { PageMessage } from "./messages.ts";

/** A screen in the side panel's tool menu (see features/tools.ts). */
export interface Tool {
  component: LazyExoticComponent<ComponentType>;
  description: string;
  id: string;
  label: string;
}

/** A block on the Settings tool (see features/settings/sections.ts). */
export interface SettingsSection {
  component: ComponentType;
  id: string;
}

/** A feature's part in the background (see features/background.ts). */
export interface BackgroundFeature {
  id: string;
  /** Reads every captured game request. */
  onGameCall?: GameCallHandler;
  /** Runs once when the background starts: register listeners here. */
  setup?: () => void;
}

/** Each kind of message on its own: a plain `Omit` would mix their fields. */
type WithoutSource<T> = T extends unknown ? Omit<T, "source"> : never;

/**
 * Sends a message from the game page to the background, through entrypoints/content.ts. It is
 * tagged with its source on the way.
 */
export type PostPageMessage = (message: WithoutSource<PageMessage>) => void;

/** A feature's part in the game page's own world (see features/page.ts). */
export type PageCollector = (post: PostPageMessage) => void;
