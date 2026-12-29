/** What the relay takes. The extension stays far below all of it. */

/** The path of the relay on the server. */
export const RELAY_PATH = "/relay";

/** In bytes, for one message to the server. A full side with a plan for everyone fits. */
export const MAX_MESSAGE_BYTES = 16_384;

/** In characters, for the sealed state of one member. Leaves room for the message around it. */
export const MAX_BOX_LENGTH = 16_000;

/** More than one side of the largest fort. */
export const MAX_ROOM_MEMBERS = 150;

/** For the whole server. */
export const MAX_CONNECTIONS = 5000;

/** How many messages a member can send at once, and how fast it gets them back. */
export const MESSAGE_BURST = 20;
export const MESSAGES_PER_SECOND = 5;

/** Whoever connects and doesn't join a room is disconnected. */
export const JOIN_TIMEOUT_MS = 10_000;

/** How often a member says that it is still there. Chrome stops the extension after 30 seconds. */
export const PING_INTERVAL_MS = 20_000;

/** A connection that was silent for this long is lost, for either side. */
export const SILENCE_TIMEOUT_MS = 60_000;
