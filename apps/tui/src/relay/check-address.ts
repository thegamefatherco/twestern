import { parseMessage, serverMessageSchema } from "@western/relay/protocol";
import type { ClientMessage } from "@western/relay/protocol";

const ANSWER_TIMEOUT_MS = 10_000;
const PING: ClientMessage = { type: "ping" };

/** Whether a relay answers at an address. Joins no room, so it doesn't count as a player. */
export const checkAddress = async (address: string): Promise<boolean> => {
  const socket = new WebSocket(address);
  const { promise, resolve } = Promise.withResolvers<boolean>();
  const timer = setTimeout(() => {
    resolve(false);
  }, ANSWER_TIMEOUT_MS);
  const fail = (): void => {
    resolve(false);
  };
  socket.addEventListener("open", () => {
    socket.send(JSON.stringify(PING));
  });
  socket.addEventListener("message", ({ data }) => {
    resolve(parseMessage(serverMessageSchema, data)?.type === "pong");
  });
  socket.addEventListener("close", fail);
  socket.addEventListener("error", fail);
  const isReachable = await promise;
  clearTimeout(timer);
  socket.close();
  return isReachable;
};
