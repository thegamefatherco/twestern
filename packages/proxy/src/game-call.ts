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
