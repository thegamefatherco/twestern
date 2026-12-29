import { ENV } from "../../src/env.ts";

/** Where teams meet; `null` for a build without a relay, which then has no teams. */
export const RELAY_URL: string | null = ENV.VITE_RELAY_URL || null;
