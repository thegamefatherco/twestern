const SEPARATOR = "|";

export interface ServerIds {
  /** "<prefix>|<server>|…" */
  create: (server: string, ...parts: string[]) => string;
  /** The server in an id made by `create`, or null for another feature's id. */
  serverOf: (id: string) => string | null;
}

/** Alarms and notifications are shared by all features, so their ids say whose they are. */
export const createServerIds = (prefix: string): ServerIds => ({
  create: (server, ...parts) => [prefix, server, ...parts].join(SEPARATOR),
  serverOf: (id) => {
    const [idPrefix, server] = id.split(SEPARATOR);
    return idPrefix === prefix && server !== undefined ? server : null;
  },
});
