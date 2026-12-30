import { useEffect, useState } from "react";

/** A new domain needs a moment. Asking too early makes the computer remember that it isn't there. */
const FIRST_CHECK_MS = 3000;
const RETRY_MS = 5000;
const RECHECK_MS = 60_000;

export type Reachability = "checking" | "reachable" | "unreachable";

export type CheckAddress = (address: string) => Promise<boolean>;

/** Whether the relay answers at its public address, checked again and again. */
export const useReachable = (
  address: string,
  checkAddress: CheckAddress
): Reachability => {
  const [reachability, setReachability] = useState<Reachability>("checking");

  useEffect(() => {
    let isActive = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const check = async (): Promise<void> => {
      const isReachable = await checkAddress(address);
      if (isActive) {
        setReachability(isReachable ? "reachable" : "unreachable");
        schedule(isReachable ? RECHECK_MS : RETRY_MS);
      }
    };
    const schedule = (delay: number): void => {
      timer = setTimeout(() => {
        void check();
      }, delay);
    };
    schedule(FIRST_CHECK_MS);
    return () => {
      isActive = false;
      clearTimeout(timer);
    };
  }, [address, checkAddress]);

  return reachability;
};
