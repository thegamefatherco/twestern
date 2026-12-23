import { GAME_DOMAINS } from "@western/proxy/domains";

export const FARO_RULESET_ID = "faro";
export const FARO_RULES_FILE = "rules/faro.json";

/**
 * Faro (InnoGames' telemetry) is two scripts on the game's own host that report to
 * faro.innogames.de. The game checks that Faro exists before using it, so it runs fine without.
 */
export const FARO_RULES = [
  {
    action: { type: "block" },
    condition: { requestDomains: ["faro.innogames.de"] },
    id: 1,
  },
  {
    action: { type: "block" },
    condition: {
      requestDomains: [...GAME_DOMAINS],
      urlFilter: "/lib/faro-web-",
    },
    id: 2,
  },
];
