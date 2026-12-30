import { parseRelayUrl } from "@western/relay/address";
import type { RelayUrlResult } from "@western/relay/address";
import { RELAY_PATH } from "@western/relay/limits";

const HAS_SCHEME = /^[a-z][a-z\d+.-]*:\/\//iu;

/**
 * The relay's address from what its owner typed: a domain is enough. Checked in the same way as in
 * the extension, so that players can use whatever comes out of it.
 */
export const parsePublicAddress = (text: string): RelayUrlResult => {
  const trimmed = text.trim();
  const withScheme = HAS_SCHEME.test(trimmed)
    ? trimmed.replace(/^http(s?):/iu, "ws$1:")
    : `wss://${trimmed}`;
  const result = parseRelayUrl(withScheme);
  if ("problem" in result) {
    return result;
  }
  const url = new URL(result.url);
  if (url.pathname === "/") {
    url.pathname = RELAY_PATH;
  }
  return { url: url.href };
};

/** The address on this computer. */
export const localAddress = (port: number): string =>
  `ws://localhost:${port}${RELAY_PATH}`;
