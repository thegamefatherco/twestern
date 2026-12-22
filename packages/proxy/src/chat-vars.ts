/** The chat service, under the game's `serviceURL` ("/gameservice"). */
const CHAT_PATH = /\/chat\/?$/;
/** The chat entry that lists every `window` variable added since the page loaded. */
const VARIABLES_OP = "var_dec";
/** The chat entry that lists every `window` style added since the page loaded. */
const STYLES_OP = "style_dec";
/** What the game itself sends when it has nothing to say. */
const IDLE_OP = "nop";

interface ChatEntry {
  op: string;
  stamp?: number;
}

const isEntry = (value: unknown): value is ChatEntry =>
  typeof value === "object" &&
  value !== null &&
  "op" in value &&
  typeof value.op === "string";

/**
 * jQuery sends spaces as "+", which `decodeURIComponent` alone would leave in chat messages.
 * Not `replaceAll`: the game overrides it with a version that reads "+" as a regular expression.
 */
const decodeForm = (body: string): string =>
  decodeURIComponent(body.split("+").join("%20"));

const encodeForm = (text: string): string =>
  encodeURIComponent(text).split("%20").join("+");

const parseMessage = (body: string): { batch: ChatEntry[] } | null => {
  try {
    const message: unknown = JSON.parse(decodeForm(body));
    return typeof message === "object" &&
      message !== null &&
      "batch" in message &&
      Array.isArray(message.batch) &&
      message.batch.every(isEntry)
      ? { ...message, batch: message.batch }
      : null;
  } catch {
    return null;
  }
};

/**
 * Takes the list of `window` variables, which names the player's other scripts, out of a chat
 * request. Any other body is returned exactly as it was.
 */
export const withoutScriptVars = (url: URL, body: string): string => {
  if (!CHAT_PATH.test(url.pathname)) {
    return body;
  }

  if (!body.includes(STYLES_OP) && !body.includes(VARIABLES_OP)) {
    return body;
  }

  const message = parseMessage(body);

  if (message === null) {
    return body;
  }

  const batch = message.batch.filter(
    (entry) => entry.op !== VARIABLES_OP && entry.op !== STYLES_OP
  );

  if (batch.length === message.batch.length) {
    return body;
  }

  if (batch.length === 0) {
    const idle = { op: IDLE_OP, stamp: message.batch[0]?.stamp, to: null };
    batch.push(idle);
  }

  return encodeForm(JSON.stringify({ ...message, batch }));
};
