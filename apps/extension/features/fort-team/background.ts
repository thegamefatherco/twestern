import { createServerUpdater } from "../../core/queued-update.ts";
import type { OwnOrder } from "../fort-battle/messages.ts";
import { currentWindow } from "../fort-battle/state.ts";
import { fortBattlesItem } from "../fort-battle/storage.ts";
import { playersItem } from "../player/storage.ts";
import type { BackgroundFeature } from "../types.ts";
import { deriveRoom } from "./crypto.ts";
import type { TeamBattle } from "./crypto.ts";
import { connectTeam } from "./link.ts";
import type { TeamLink } from "./link.ts";
import {
  finishedIn,
  isSameState,
  ownStateOf,
  teamBattleOf,
} from "./own-state.ts";
import { loadRelayUrl } from "./relay-url.ts";
import { retryDelay } from "./retry.ts";
import {
  relayUrlItem,
  teamCodesItem,
  teamPlansItem,
  teamsItem,
} from "./storage.ts";
import { NO_TEAM, updateTeam } from "./team-state.ts";
import type { TeamChange } from "./team-state.ts";

const updateTeams = createServerUpdater(teamsItem, "the fort team");

const applyChange = async (
  server: string,
  change: TeamChange
): Promise<void> => {
  await updateTeams(server, (state = NO_TEAM) => updateTeam(state, change));
};

/** The connection of one world. In memory only: when the background stops, so does the connection. */
interface Connection {
  battle: TeamBattle;
  failures: number;
  /** `null` while waiting for the next try. */
  link: TeamLink | null;
  timer?: ReturnType<typeof setTimeout>;
  /** The relay it goes through. */
  url: string;
}

const connections = new Map<string, Connection>();

const disconnect = (server: string): void => {
  const connection = connections.get(server);
  connection?.link?.close();
  clearTimeout(connection?.timer);
  connections.delete(server);
};

const isSameBattle = (a: TeamBattle, b: TeamBattle): boolean =>
  a.code === b.code && a.side === b.side && a.uid === b.uid;

const connect = async (connection: Connection): Promise<void> => {
  const { battle, url } = connection;
  const { server, uid } = battle;
  await applyChange(server, { type: "connecting", uid });
  const room = await deriveRoom(battle);
  // Nothing else can end it in the meantime: syncs of a world wait for each other.
  connection.link = connectTeam(url, room, async (change) => {
    // The battle can be another one by now.
    if (connections.get(server) !== connection) {
      return;
    }
    await applyChange(server, change);
    if (change.type === "connected") {
      connection.failures = 0;
      void syncTeam(server);
    } else if (change.type === "lost") {
      connection.link = null;
      connection.failures += 1;
      connection.timer = setTimeout(
        () => {
          void retry(connection);
        },
        retryDelay(connection.failures, change.problem, Math.random())
      );
    }
  });
};

/** Connects, stays connected or leaves, and tells the team what is new. */
const sync = async (server: string): Promise<void> => {
  const [url, codes, battles, players, plans, teams] = await Promise.all([
    loadRelayUrl(),
    teamCodesItem.getValue(),
    fortBattlesItem.getValue(),
    playersItem.getValue(),
    teamPlansItem.getValue(),
    teamsItem.getValue(),
  ]);
  const team = teams[server] ?? NO_TEAM;
  const open = currentWindow(battles[server] ?? []);
  const battle = teamBattleOf(server, codes[server] ?? null, open);
  if (url === null || battle === null || open === null) {
    disconnect(server);
    if (team.status !== "off") {
      await applyChange(server, { type: "off" });
    }
    return;
  }

  const existing = connections.get(server);
  if (
    existing === undefined ||
    existing.url !== url ||
    !isSameBattle(existing.battle, battle)
  ) {
    disconnect(server);
    const connection: Connection = { battle, failures: 0, link: null, url };
    connections.set(server, connection);
    await connect(connection);
    return;
  }
  if (existing.link === null || team.status !== "connected") {
    return;
  }
  const stored = plans[server] ?? null;
  const finished = finishedIn(open, stored, team.finished);
  if (finished.join(",") !== team.finished.join(",")) {
    await applyChange(server, { finished, type: "finished" });
  }
  const own = ownStateOf({
    finished,
    now: Date.now(),
    open,
    order: team.order,
    ownId: players[server]?.id ?? null,
    stored,
  });
  // Emptied when connecting, so the first one is always sent.
  if (own !== null && !isSameState(own, team.own)) {
    await applyChange(server, { own, type: "own" });
    await existing.link.publish(own);
  }
};

const queues = new Map<string, Promise<void>>();

/** Runs a step for a world after those before it. */
const enqueue = async (
  server: string,
  step: () => Promise<void>
): Promise<void> => {
  const previous = queues.get(server);
  const run = async (): Promise<void> => {
    await previous;
    try {
      await step();
    } catch (error) {
      console.error("[western] Could not keep up with the fort team", error);
    }
  };
  const next = run();
  queues.set(server, next);
  await next;
};

/** Safe to call at any time: it does nothing when nothing changed. */
export async function syncTeam(server: string): Promise<void> {
  await enqueue(server, async () => {
    await sync(server);
  });
}

const retry = async (connection: Connection): Promise<void> => {
  const { server } = connection.battle;
  await enqueue(server, async () => {
    if (connections.get(server) === connection && connection.link === null) {
      await connect(connection);
    }
  });
};

/** Keeps what the player chose to do next, and tells the team. */
export const saveOwnOrder = async (
  server: string,
  order: OwnOrder
): Promise<void> => {
  if ((await loadRelayUrl()) === null) {
    return;
  }
  await applyChange(server, { order, type: "order" });
  await syncTeam(server);
};

/** After any change: worlds that nothing changed for are done at once. */
const syncAll = async (): Promise<void> => {
  try {
    const codes = await teamCodesItem.getValue();
    // Also worlds that are only connected: deleting all data leaves no code to find them by.
    const servers = new Set([...Object.keys(codes), ...connections.keys()]);
    await Promise.all([...servers].map(syncTeam));
  } catch (error) {
    console.error("[western] Could not read the fort teams", error);
  }
};

/** Shares the player's moves with their team while a battle's window is open. */
export const fortTeamSharing: BackgroundFeature = {
  id: "fort-team",
  setup: () => {
    const items = [fortBattlesItem, relayUrlItem, teamCodesItem, teamPlansItem];
    for (const item of items) {
      item.watch(() => {
        void syncAll();
      });
    }
    void syncAll();
  },
};
