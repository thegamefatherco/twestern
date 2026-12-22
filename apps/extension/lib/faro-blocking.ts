import { FARO_RULESET_ID } from "./faro-rules.ts";
import { blockFaroItem } from "./storage-items.ts";

/** Makes the browser's rules match the saved choice: Chrome resets them on every update. */
const applyFaroBlocking = async (): Promise<void> => {
  try {
    const isBlocking = await blockFaroItem.getValue();
    await browser.declarativeNetRequest.updateEnabledRulesets(
      isBlocking
        ? { enableRulesetIds: [FARO_RULESET_ID] }
        : { disableRulesetIds: [FARO_RULESET_ID] }
    );
  } catch (error) {
    console.error("[western] Could not update Faro blocking", error);
  }
};

/** Keeps blocking in step with the switch in the side panel. Runs in the background. */
export const syncFaroBlocking = (): void => {
  browser.runtime.onInstalled.addListener(() => {
    void applyFaroBlocking();
  });
  blockFaroItem.watch(() => {
    void applyFaroBlocking();
  });
};
