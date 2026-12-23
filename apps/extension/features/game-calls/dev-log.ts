import type { BackgroundFeature } from "../types.ts";

/** Logs every captured game request. Only registered in development. */
export const gameCallLog: BackgroundFeature = {
  id: "game-call-log",
  onGameCall: (call, server) => {
    const name = call.action ?? call.mode ?? call.ajax ?? "";
    console.debug(`[western] ${server} ${call.window}/${name}`, call.status);
  },
};
