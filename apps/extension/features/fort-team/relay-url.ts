import { ENV } from "../../src/env.ts";
import { relayUrlItem } from "./storage.ts";

/** The relay that comes with this build; `null` for a build without one. */
export const DEFAULT_RELAY_URL: string | null = ENV.VITE_RELAY_URL || null;

/** Where teams meet: the user's own relay, or the build's. `null` without either: then there are no teams. */
export const relayUrlOf = (custom: string | null): string | null =>
  custom ?? DEFAULT_RELAY_URL;

export const loadRelayUrl = async (): Promise<string | null> =>
  relayUrlOf(await relayUrlItem.getValue());
