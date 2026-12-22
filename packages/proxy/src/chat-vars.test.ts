import { expect, test } from "bun:test";

import { withoutScriptVars } from "./chat-vars.ts";

const CHAT = new URL("https://ro16.the-west.ro/gameservice/chat/");
const variables = { op: "var_dec", stamp: 5, to: null, vars: ["TWDB", "WTK"] };
const text = {
  message: "1 + 1 = 100% ă & b",
  op: "send",
  stamp: 6,
  to: "room_1",
};

const encode = (batch: unknown[]): string =>
  encodeURIComponent(
    JSON.stringify({ batch, clid: "abc", messageid: 1 })
  ).replaceAll("%20", "+");
const decode = (body: string): unknown =>
  JSON.parse(decodeURIComponent(body.replaceAll("+", "%20")));

test("removes the variable list and keeps the rest of the batch", () => {
  const body = withoutScriptVars(CHAT, encode([variables, text]));
  expect(decode(body)).toEqual({ batch: [text], clid: "abc", messageid: 1 });
});

test("sends the game's idle entry when nothing else is left", () => {
  expect(decode(withoutScriptVars(CHAT, encode([variables])))).toMatchObject({
    batch: [{ op: "nop", stamp: 5, to: null }],
  });
});

test("leaves every other body exactly as it was", () => {
  const mention = encode([{ ...text, message: "var_dec" }]);
  expect(withoutScriptVars(CHAT, mention)).toBe(mention);
  expect(withoutScriptVars(CHAT, "var_dec %")).toBe("var_dec %");
  const elsewhere = new URL("https://ro16.the-west.ro/game.php");
  const body = encode([variables]);
  expect(withoutScriptVars(elsewhere, body)).toBe(body);
});
