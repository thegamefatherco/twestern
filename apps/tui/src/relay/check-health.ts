import { localHostOf } from "./local-host.ts";

const ANSWER_TIMEOUT_MS = 3000;

/** Whether a relay runs on this computer, for Docker and other supervisors. */
export const checkHealth = async (
  host: string,
  port: number
): Promise<boolean> => {
  try {
    const response = await fetch(`http://${localHostOf(host)}:${port}/`, {
      signal: AbortSignal.timeout(ANSWER_TIMEOUT_MS),
    });
    return response.ok;
  } catch {
    return false;
  }
};
