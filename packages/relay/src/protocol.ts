import { z } from "zod";

import { MAX_BOX_LENGTH, MAX_ROOM_MEMBERS } from "./limits.ts";

/** 128 bits in base64url. Made from the team's code, which can't be worked out from it. */
const roomSchema = z.string().regex(/^[\w-]{22}$/u);

/** The sealed state of one member, in base64url. Only the team has the key. */
const boxSchema = z
  .string()
  .min(1)
  .max(MAX_BOX_LENGTH)
  .regex(/^[\w-]+$/u);

/** Given out by the server, for one connection. */
const memberSchema = z.string().min(1).max(64);

const memberBoxSchema = z.object({ box: boxSchema, member: memberSchema });

/** What a member can send. */
export const clientMessageSchema = z.discriminatedUnion("type", [
  /** The first message; a connection is only ever in one room. */
  z.object({ room: roomSchema, type: z.literal("join") }),
  /** All of the member's state. Replaces what it sent before. */
  z.object({ box: boxSchema, type: z.literal("publish") }),
  z.object({ type: z.literal("ping") }),
]);

export type ClientMessage = z.infer<typeof clientMessageSchema>;

export const RELAY_PROBLEMS = [
  /** The room or the server has no place left. */
  "full",
  /** The message isn't one of those above, or came at the wrong time. */
  "invalid",
  "too-fast",
] as const;

export type RelayProblem = (typeof RELAY_PROBLEMS)[number];

/** What the server sends. */
export const serverMessageSchema = z.discriminatedUnion("type", [
  /** The state of everyone who was there before. */
  z.object({
    members: z
      .array(z.object({ box: boxSchema.nullable(), member: memberSchema }))
      .max(MAX_ROOM_MEMBERS),
    type: z.literal("welcome"),
  }),
  z.object({ member: memberSchema, type: z.literal("joined") }),
  memberBoxSchema.extend({ type: z.literal("box") }),
  z.object({ member: memberSchema, type: z.literal("left") }),
  z.object({ type: z.literal("pong") }),
  /** The last message: the server closes the connection after it. */
  z.object({ problem: z.enum(RELAY_PROBLEMS), type: z.literal("error") }),
]);

export type ServerMessage = z.infer<typeof serverMessageSchema>;

/** Reads a message from the other side; `null` for anything else. */
export const parseMessage = <T>(
  schema: z.ZodType<T>,
  data: unknown
): T | null => {
  if (typeof data !== "string") {
    return null;
  }
  try {
    const message = schema.safeParse(JSON.parse(data));
    return message.success ? message.data : null;
  } catch {
    return null;
  }
};
