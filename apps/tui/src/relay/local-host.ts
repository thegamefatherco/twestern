const ANY_HOST: ReadonlySet<string> = new Set(["0.0.0.0", "::", "[::]"]);

/** How to get to a relay on this computer that listens on `host`, as part of an address. */
export const localHostOf = (host: string): string => {
  if (ANY_HOST.has(host)) {
    return "127.0.0.1";
  }
  return host.includes(":") && !host.startsWith("[") ? `[${host}]` : host;
};
