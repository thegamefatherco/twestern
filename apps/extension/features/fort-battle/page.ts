import { fortMapIdOf } from "@western/proxy/game-call";
import { onCapture } from "@western/proxy/proxy";
import type {
  FortBattleCharacter,
  FortBattleGameInfo,
  FortBattleMapInfo,
  FortBattlePlayerInfo,
  FortBattleRoundInfo,
  TheWestWindow,
} from "@western/types/parent/window.d";

import { createDelayedSend, onGameLoaded } from "../../core/game-page.ts";
import type { PageCollector, PostPageMessage } from "../types.ts";
import { readFortMap } from "./read-fort-map.ts";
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

/** Sends a fort's grid, with the names the game gives its sectors. */
type SendMap = (fortId: number, info: FortBattleMapInfo) => void;

const createSendMap =
  (game: Partial<TheWestWindow>, post: PostPageMessage): SendMap =>
  (fortId, info) => {
    const map = readFortMap(
      info,
      (sourceId) => game.FortBattleWindow?.getSectorLabelText(sourceId) ?? false
    );
    post({ fortId, map, type: "fort-battle-map" });
  };

/** Before a battle, the game asks its server for the map instead of its connection. */
const watchMapRequests = (sendMap: SendMap): void => {
  onCapture(({ response, url }) => {
    const fortId = fortMapIdOf(url);
    if (fortId !== null) {
      sendMap(fortId, JSON.parse(response) as FortBattleMapInfo);
    }
  });
};

/** Follows one fort's battle through the signals its connection gives. */
const watchBattle = (
  fortId: number,
  listen: Listen,
  maxFlagRounds: () => number | null,
  post: PostPageMessage,
  sendMap: SendMap,
  onFinish: (results: string) => void
): void => {
  let characters: readonly FortBattleCharacter[] | undefined;
  let clock: RoundClock | undefined;
  let ownPlayerId: number | undefined;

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
    post({ battle, type: "fort-battle-live" });
  };
  const sendSoon = createDelayedSend(send, LIVE_DELAY_MS);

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
  listen(`${signal}_map_info`, (info: FortBattleMapInfo) => {
    sendMap(fortId, info);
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

const watchWindows = (
  { EventHandler, Game }: Partial<TheWestWindow>,
  post: PostPageMessage,
  sendMap: SendMap
): void => {
  if (EventHandler === undefined || Game === undefined) {
    return;
  }
  const watchedForts = new Set<number>();
  let windows: string[] = [];
  let finishedResults: string | undefined;

  const sendWindows = (): void => {
    post({ type: "fort-battle-windows", windows });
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
      sendMap,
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
      post({ results: finishedResults, type: "fort-battle-finished" });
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

/** Sends which fort battle windows are open, their forts' grids and the battles in progress. */
export const collectFortBattles: PageCollector = (post) => {
  onGameLoaded((game) => {
    const sendMap = createSendMap(game, post);
    watchMapRequests(sendMap);
    watchWindows(game, post, sendMap);
  });
};
