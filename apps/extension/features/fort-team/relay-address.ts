/** Checks the address of a relay. Apart from `relay-url.ts`, which needs the build's settings. */

export type RelayUrlResult = { problem: string } | { url: string };

/** Browsers only allow connections without encryption to the user's own computer. */
const LOCAL_HOSTS: ReadonlySet<string> = new Set([
  "127.0.0.1",
  "[::1]",
  "localhost",
]);

const NOT_AN_ADDRESS =
  "This isn't a relay's address. It looks like wss://example.com/relay.";
const NOT_ENCRYPTED =
  "The address has to start with wss://. Only a relay on your own computer can use ws://.";
const HAS_LOGIN = "Leave out the user name and password.";

/** The address the user typed, or why it can't be used. */
export const parseRelayUrl = (text: string): RelayUrlResult => {
  const trimmed = text.trim();
  if (!URL.canParse(trimmed)) {
    return { problem: NOT_AN_ADDRESS };
  }
  const { hash, hostname, href, password, protocol, username } = new URL(
    trimmed
  );
  if ((protocol !== "wss:" && protocol !== "ws:") || hash !== "") {
    return { problem: NOT_AN_ADDRESS };
  }
  if (protocol === "ws:" && !LOCAL_HOSTS.has(hostname)) {
    return { problem: NOT_ENCRYPTED };
  }
  return username === "" && password === ""
    ? { url: href }
    : { problem: HAS_LOGIN };
};
