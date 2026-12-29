import { useEffect, useState } from "react";

/** As declared in `wxt.config.ts`: moves are read from the game's page. */
const SHARED_DATA = { data_collection: ["websiteContent"] };

type AskToShare = () => Promise<boolean>;

/** Without a question from the browser, the words above the code field have to be enough. */
const agree: AskToShare = async () => await Promise.resolve(true);

const askFirefox: AskToShare = async () => {
  try {
    // The types don't have it yet.
    return await browser.permissions.request(
      SHARED_DATA as Browser.permissions.Permissions
    );
  } catch (error) {
    console.error("[western] Could not ask to share moves", error);
    return false;
  }
};

/**
 * Firefox 140 and later ask the user themselves before an extension may send data. Only right
 * after a click, so whether this browser does is found out before. `undefined` until then.
 */
export const useAskToShare = (): AskToShare | undefined => {
  const [ask, setAsk] = useState<AskToShare>();
  useEffect(() => {
    let isActive = true;
    const check = async (): Promise<void> => {
      let next = agree;
      try {
        next =
          "data_collection" in (await browser.permissions.getAll())
            ? askFirefox
            : agree;
      } catch (error) {
        console.error("[western] Could not read the permissions", error);
      }
      if (isActive) {
        setAsk(() => next);
      }
    };
    void check();
    return () => {
      isActive = false;
    };
  }, []);
  return ask;
};
