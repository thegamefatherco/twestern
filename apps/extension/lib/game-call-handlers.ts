import type { GameCall } from "@western/proxy/game-call-schema";

export type GameCallHandler = (
  call: GameCall,
  server: string
) => void | Promise<void>;

const logCall: GameCallHandler = (call, server) => {
  const name = call.action ?? call.mode ?? call.ajax ?? "";
  console.debug(`[western] ${server} ${call.window}/${name}`, call.status);
};

/** Features that read the game's requests go here. Bodies aren't stored anywhere by default. */
const HANDLERS: readonly GameCallHandler[] = import.meta.env.DEV
  ? [logCall]
  : [];

/** Gives a captured call to every handler; one that fails doesn't stop the others. */
export const handleGameCall = async (
  call: GameCall,
  server: string
): Promise<void> => {
  for (const handler of HANDLERS) {
    try {
      await handler(call, server);
    } catch (error) {
      console.error("[western] A game call handler failed", error);
    }
  }
};
