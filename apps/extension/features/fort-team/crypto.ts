import type { BattleSide } from "../fort-battle/battle.ts";

/**
 * What a team sends is sealed with a key made from its code. The relay only knows the room's id,
 * from which neither the code nor the key can be worked out.
 */

/** Which battle a team is in. */
export interface TeamBattle {
  code: string;
  /** The world's host. */
  server: string;
  side: BattleSide;
  /** The battle's window: a maneuver at the same fort has another one. */
  uid: string;
}

/** Where a team meets for one battle. */
export interface TeamRoom {
  id: string;
  key: CryptoKey;
}

const ROOM_ID_BITS = 128;
const KEY_BITS = 256;
/** Bytes, as recommended for AES-GCM. */
const NONCE_LENGTH = 12;

const encoder = new TextEncoder();

const toBase64Url = (bytes: Uint8Array): string =>
  btoa(Array.from(bytes, (byte) => String.fromCodePoint(byte)).join(""))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");

const fromBase64Url = (text: string): Uint8Array<ArrayBuffer> =>
  Uint8Array.from(
    atob(text.replaceAll("-", "+").replaceAll("_", "/")),
    (character) => character.codePointAt(0) ?? 0
  );

/** Each side of each battle has a room and a key of its own, even with the same code. */
export const deriveRoom = async ({
  code,
  server,
  side,
  uid,
}: TeamBattle): Promise<TeamRoom> => {
  const secret = await crypto.subtle.importKey(
    "raw",
    encoder.encode(code),
    "HKDF",
    false,
    ["deriveBits", "deriveKey"]
  );
  const paramsFor = (purpose: string) => ({
    hash: "SHA-256",
    info: encoder.encode(`western fort team ${purpose}`),
    name: "HKDF",
    salt: encoder.encode([server, uid, side].join("|")),
  });
  const [id, key] = await Promise.all([
    crypto.subtle.deriveBits(paramsFor("room"), secret, ROOM_ID_BITS),
    crypto.subtle.deriveKey(
      paramsFor("key"),
      secret,
      { length: KEY_BITS, name: "AES-GCM" },
      false,
      ["decrypt", "encrypt"]
    ),
  ]);
  return { id: toBase64Url(new Uint8Array(id)), key };
};

/** Seals a value for the members of a room. */
export const seal = async (
  { id, key }: TeamRoom,
  value: unknown
): Promise<string> => {
  const nonce = crypto.getRandomValues(new Uint8Array(NONCE_LENGTH));
  const sealed = await crypto.subtle.encrypt(
    { additionalData: encoder.encode(id), iv: nonce, name: "AES-GCM" },
    key,
    encoder.encode(JSON.stringify(value))
  );
  const box = new Uint8Array(NONCE_LENGTH + sealed.byteLength);
  box.set(nonce);
  box.set(new Uint8Array(sealed), NONCE_LENGTH);
  return toBase64Url(box);
};

/** Opens what another member sealed. Throws when it wasn't sealed for this room, or was changed. */
export const open = async (
  { id, key }: TeamRoom,
  box: string
): Promise<unknown> => {
  const bytes = fromBase64Url(box);
  const opened = await crypto.subtle.decrypt(
    {
      additionalData: encoder.encode(id),
      iv: bytes.subarray(0, NONCE_LENGTH),
      name: "AES-GCM",
    },
    key,
    bytes.subarray(NONCE_LENGTH)
  );
  return JSON.parse(new TextDecoder().decode(opened));
};
