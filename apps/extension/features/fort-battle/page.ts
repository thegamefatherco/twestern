import { fortMapIdOf, isPastBattleUrl } from "@western/proxy/game-call";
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
import type { FortMap } from "./battle.ts";
import { readFortMap } from "./read-fort-map.ts";
import { readLiveBattle } from "./read-live-battle.ts";
import type { RoundClock } from "./read-live-battle.ts";
import { readOwnOrder } from "./read-own-order.ts";
import { countRound, resumeCount } from "./shot-stats.ts";
import type { ShotCount } from "./shot-stats.ts";
import {
  RESULTS_WINDOW_UID,
  fortIdOf,
  isFortBattleWindow,
} from "./window-uid.ts";

/** Players come online in bursts, and the game applies a round after it signals it. */
const LIVE_DELAY_MS = 100;

/** Browsers may stop the background after 30 seconds without a message. */
const ALIVE_INTERVAL_MS = 20_000;

type Listen = TheWestWindow["EventHandler"]["listen"];

/** Reads a fort's grid, with the names the game gives its sectors. */
type ReadMap = (info: FortBattleMapInfo) => FortMap;

const createReadMap =
  (game: Partial<TheWestWindow>): ReadMap =>
  (info) =>
    readFortMap(
      info,
      (sourceId) => game.FortBattleWindow?.getSectorLabelText(sourceId) ?? false
    );

type SendMap = (fortId: number, info: FortBattleMapInfo) => void;

const createSendMap =
  (readMap: ReadMap, post: PostPageMessage): SendMap =>
  (fortId, info) => {
    post({ fortId, map: readMap(info), type: "fort-battle-map" });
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

/** The grid in the results of a past battle; `null` when there is none that can be read. */
const readPastMap = (response: string, readMap: ReadMap): FortMap | null => {
  try {
    const { stats } = JSON.parse(response) as {
      stats?: { result?: { map?: FortBattleMapInfo } };
    };
    const info = stats?.result?.map;
    return info === undefined ? null : readMap(info);
  } catch (error) {
    console.error("[western] Could not read the map of a past battle", error);
    return null;
  }
};

/** The results of a past battle come with its map and everything that happened in it. */
const watchPastBattles = (readMap: ReadMap, post: PostPageMessage): void => {
  onCapture(({ response, url }) => {
    if (isPastBattleUrl(url)) {
      const map = readPastMap(response, readMap);
      post({ map, response, type: "fort-battle-past" });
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
  let isLeader = false;
  let ownPlayerId: number | undefined;
  let shots: { count: ShotCount; round: number } | undefined;

  const send = (): void => {
    if (
      characters === undefined ||
      clock === undefined ||
      ownPlayerId === undefined ||
      shots === undefined
    ) {
      return;
    }
    const battle = readLiveBattle({
      characters,
      clock,
      fortId,
      maxFlagRounds: maxFlagRounds(),
      ownPlayerId,
      shots: shots.count,
    });
    post({ battle, type: "fort-battle-live" });
  };
  const sendSoon = createDelayedSend(send, LIVE_DELAY_MS);

  // On its own: a new order isn't a new round, which would be saved again.
  const sendOrder = createDelayedSend((): void => {
    const order = readOwnOrder({
      characters: characters ?? [],
      fortId,
      isLeader,
      ownPlayerId,
    });
    if (order !== null) {
      post({ order, type: "fort-battle-order" });
    }
  }, LIVE_DELAY_MS);

  const signal = `fort_battle_${fortId}_received`;
  listen(`${signal}_game_info`, (info: FortBattleGameInfo) => {
    // The first message of a connection: the characters of an earlier one are out of date.
    characters = undefined;
    clock = {
      flagRounds: info.flagroundcounter,
      nextRoundAt: Date.now() + info.starttime,
      round: info.roundnumber,
    };
    isLeader = Boolean(info.isLeader);
    ownPlayerId = info.playerid;
  });
  listen(`${signal}_map_info`, (info: FortBattleMapInfo) => {
    sendMap(fortId, info);
  });
  listen(`${signal}_player_info`, (info: FortBattlePlayerInfo) => {
    ({ characters } = info);
    const round = clock?.round ?? 0;
    shots = { count: resumeCount(shots, characters, round), round };
    sendSoon();
    sendOrder();
  });
  listen(`${signal}_round_info`, (info: FortBattleRoundInfo) => {
    clock = {
      flagRounds: info.flagroundcounter,
      nextRoundAt: Date.now() + info.nextroundstart,
      round: info.roundnumber,
    };
    if (shots !== undefined) {
      shots = {
        count: countRound(shots.count, info.charinfo),
        round: info.roundnumber,
      };
    }
    sendSoon();
    sendOrder();
  });
  // The game confirms every order, and then keeps it with the player's character.
  listen(`${signal}_confirmation`, sendOrder);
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
  let finished: { fortId: number; results: string } | undefined;

  const sendWindows = (): void => {
    post({ type: "fort-battle-windows", windows });
  };
  setInterval(() => {
    if (windows.some((uid) => fortIdOf(uid) !== null)) {
      post({ type: "fort-battle-alive" });
    }
  }, ALIVE_INTERVAL_MS);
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
        finished = { fortId, results };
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
    if (uid === RESULTS_WINDOW_UID && finished !== undefined) {
      post({ ...finished, type: "fort-battle-finished" });
      finished = undefined;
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
    const readMap = createReadMap(game);
    const sendMap = createSendMap(readMap, post);
    watchMapRequests(sendMap);
    watchPastBattles(readMap, post);
    watchWindows(game, post, sendMap);
  });
};
