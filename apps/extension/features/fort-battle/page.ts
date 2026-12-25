import type {
  FortBattleCharacter,
  FortBattleGameInfo,
  FortBattlePlayerInfo,
  FortBattleRoundInfo,
  TheWestWindow,
} from "@western/types/parent/window.d";

import { PAGE_SOURCE } from "../../core/page-source.ts";
import type { PageCollector, PostPageMessage } from "../types.ts";
import { readLiveBattle } from "./read-live-battle.ts";
import type { RoundClock } from "./read-live-battle.ts";
import {
  RESULTS_WINDOW_UID,
  fortIdOf,
  isFortBattleWindow,
} from "./window-uid.ts";

/** Players come online in bursts, and the game applies a round after it signals it. */
const LIVE_DELAY_MS = 100;

type Listen = TheWestWindow["EventHandler"]["listen"];

/** Follows one fort's battle through the signals its connection gives. */
const watchBattle = (
  fortId: number,
  listen: Listen,
  maxFlagRounds: () => number | null,
  post: PostPageMessage,
  onFinish: (results: string) => void
): void => {
  let characters: readonly FortBattleCharacter[] | undefined;
  let clock: RoundClock | undefined;
  let ownPlayerId: number | undefined;
  let timer: number | undefined;

  const send = (): void => {
    if (
      characters === undefined ||
      clock === undefined ||
      ownPlayerId === undefined
    ) {
      return;
    }
    const battle = readLiveBattle({
      characters,
      clock,
      fortId,
      maxFlagRounds: maxFlagRounds(),
      ownPlayerId,
    });
    post({ battle, source: PAGE_SOURCE, type: "fort-battle-live" });
  };
  const sendSoon = (): void => {
    window.clearTimeout(timer);
    timer = window.setTimeout(send, LIVE_DELAY_MS);
  };

  const signal = `fort_battle_${fortId}_received`;
  listen(`${signal}_game_info`, (info: FortBattleGameInfo) => {
    // The first message of a connection: the characters of an earlier one are out of date.
    characters = undefined;
    clock = {
      flagRounds: info.flagroundcounter,
      nextRoundAt: Date.now() + info.starttime,
      round: info.roundnumber,
    };
    ownPlayerId = info.playerid;
  });
  listen(`${signal}_player_info`, (info: FortBattlePlayerInfo) => {
    ({ characters } = info);
    sendSoon();
  });
  listen(`${signal}_round_info`, (info: FortBattleRoundInfo) => {
    clock = {
      flagRounds: info.flagroundcounter,
      nextRoundAt: Date.now() + info.nextroundstart,
      round: info.roundnumber,
    };
    sendSoon();
  });
  listen(`${signal}_online_state`, sendSoon);
  listen(`${signal}_finish_msg`, onFinish);
};

const watchWindows = (post: PostPageMessage): void => {
  const { EventHandler, Game } = window as unknown as Partial<TheWestWindow>;
  // Logged-out visits get a page without the game.
  if (EventHandler === undefined || Game === undefined) {
    return;
  }
  const watchedForts = new Set<number>();
  let windows: string[] = [];
  let finishedResults: string | undefined;

  const sendWindows = (): void => {
    post({ source: PAGE_SOURCE, type: "fort-battle-windows", windows });
  };
  const watchFort = (fortId: number): void => {
    // The game drops its own listeners with the window; these stay for the next time.
    if (watchedForts.has(fortId)) {
      return;
    }
    watchedForts.add(fortId);
    watchBattle(
      fortId,
      EventHandler.listen,
      () => Game.maxFlagHoldCount ?? null,
      post,
      (results) => {
        finishedResults = results;
      }
    );
  };

  EventHandler.listen("WINDOW_OPENED", (uid: string) => {
    if (!isFortBattleWindow(uid)) {
      return;
    }
    windows = [...windows.filter((open) => open !== uid), uid];
    sendWindows();
    const fortId = fortIdOf(uid);
    if (fortId !== null) {
      watchFort(fortId);
    }
    // The game opens the results itself when a battle ends, without asking its server.
    if (uid === RESULTS_WINDOW_UID && finishedResults !== undefined) {
      post({
        results: finishedResults,
        source: PAGE_SOURCE,
        type: "fort-battle-finished",
      });
      finishedResults = undefined;
    }
  });
  EventHandler.listen("WINDOW_CLOSED", (uid: string) => {
    if (windows.includes(uid)) {
      windows = windows.filter((open) => open !== uid);
      sendWindows();
    }
  });
  // Clears the windows that were open before the page was loaded again.
  sendWindows();
};

/** Sends which fort battle windows are open, and the battles in progress in them. */
export const collectFortBattles: PageCollector = (post) => {
  document.addEventListener(
    "DOMContentLoaded",
    () => {
      watchWindows(post);
    },
    { once: true }
  );
};
