import { MESSAGE_BURST, MESSAGES_PER_SECOND } from "@western/relay/limits";

const MS_PER_SECOND = 1000;

/** How many messages a member can still send, as of a time in milliseconds. */
export interface Allowance {
  at: number;
  left: number;
}

export const newAllowance = (now: number): Allowance => ({
  at: now,
  left: MESSAGE_BURST,
});

/** Takes one message off; `null` when there is none left. It fills up again with time. */
export const spendMessage = (
  { at, left }: Allowance,
  now: number
): Allowance | null => {
  const regained = ((now - at) / MS_PER_SECOND) * MESSAGES_PER_SECOND;
  const available = Math.min(MESSAGE_BURST, left + Math.max(0, regained));
  return available < 1 ? null : { at: now, left: available - 1 };
};
