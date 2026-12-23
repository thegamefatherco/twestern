import type { GameCall } from "@western/proxy/game-call-schema";

/** Reads one captured game request in the background. */
export type GameCallHandler = (
  call: GameCall,
  server: string
) => void | Promise<void>;

/** Gives a captured call to every handler; one that fails doesn't stop the others. */
export const dispatchGameCall = async (
  handlers: readonly GameCallHandler[],
  call: GameCall,
  server: string
): Promise<void> => {
  for (const handler of handlers) {
    try {
      await handler(call, server);
    } catch (error) {
      console.error("[western] A game call handler failed", error);
    }
  }
};
