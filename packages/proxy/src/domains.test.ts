import { describe, expect, test } from "bun:test";

import { gameServerOf } from "./domains.ts";

describe("gameServerOf", () => {
  test("gives the host of a game page, on any market", () => {
    expect(gameServerOf("https://ro16.the-west.ro/game.php?x=1#y")).toBe(
      "ro16.the-west.ro"
    );
    expect(gameServerOf("https://br1.the-west.com.br/game.php")).toBe(
      "br1.the-west.com.br"
    );
  });

  test("rejects other pages, lookalike hosts and missing URLs", () => {
    expect(gameServerOf("https://www.the-west.ro/")).toBeNull();
    expect(gameServerOf("https://evil-the-west.ro/game.php")).toBeNull();
    expect(
      gameServerOf("https://ro16.the-west.ro.evil.test/game.php")
    ).toBeNull();
    expect(gameServerOf("not a url")).toBeNull();
    const tab: { url?: string } = {};
    expect(gameServerOf(tab.url)).toBeNull();
  });
});
