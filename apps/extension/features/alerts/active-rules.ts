import { rulesToCheck } from "./options.ts";
import type { AlertRule } from "./rules.ts";
import { alertOptionsItem, alertRulesItem } from "./storage.ts";

/** The alerts of a world to check right now. */
export const loadActiveRules = async (
  server: string
): Promise<readonly AlertRule[]> => {
  const [options, servers] = await Promise.all([
    alertOptionsItem.getValue(),
    alertRulesItem.getValue(),
  ]);
  return rulesToCheck(options, servers[server]);
};

/** Calls back when there can be other alerts to check: they changed, or a pause began or ended. */
export const watchActiveRules = (onChange: () => void): void => {
  alertRulesItem.watch(onChange);
  alertOptionsItem.watch((next, previous) => {
    if (next.isPaused !== previous.isPaused) {
      onChange();
    }
  });
};
