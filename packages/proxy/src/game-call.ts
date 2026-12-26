import { GAME_PATH } from "./domains.ts";
import type { GameCall } from "./game-call-schema.ts";
import type { CapturedResponse } from "./proxy.ts";

/** The session token the game adds to its calls. */
const TOKEN_PARAM = "h";

export const withoutToken = (form: string): string => {
  const params = new URLSearchParams(form);
  if (!params.has(TOKEN_PARAM)) {
    return form;
  }
  params.delete(TOKEN_PARAM);
  return params.toString();
};

/** Whether a URL is one of the game's own calls; everything else is never read. */
export const isGameCallUrl = (url: URL): boolean =>
  url.pathname === GAME_PATH &&
  url.origin === location.origin &&
  url.searchParams.has("window");

/** Whether a URL is the game's call for the results of one past fort battle. */
export const isPastBattleUrl = (url: URL): boolean =>
  isGameCallUrl(url) &&
  url.searchParams.get("window") === "fort_battleresultpage" &&
  url.searchParams.get("mode") === "get_battle";

const FORT_MAP_PATH = /\/getfortmap\/(?<fortId>\d+)\/?$/u;

/** The fort whose map a URL asks for, before its battle starts; null for every other URL. */
export const fortMapIdOf = (url: URL): number | null => {
  if (url.origin !== location.origin) {
    return null;
  }
  const fortId = FORT_MAP_PATH.exec(url.pathname)?.groups?.fortId;
  return fortId === undefined ? null : Number(fortId);
};

export const toGameCall = (captured: CapturedResponse): GameCall => {
  const { searchParams } = captured.url;
  return {
    action: searchParams.get("action") ?? undefined,
    ajax: searchParams.get("ajax") ?? undefined,
    method: captured.method,
    mode: searchParams.get("mode") ?? undefined,
    request:
      captured.request === undefined
        ? undefined
        : withoutToken(captured.request),
    response: captured.response,
    status: captured.status,
    window: searchParams.get("window") ?? "",
  };
};
