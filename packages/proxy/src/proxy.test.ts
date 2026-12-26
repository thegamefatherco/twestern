import { afterAll, beforeAll, beforeEach, expect, test } from "bun:test";

import {
  fortMapIdOf,
  isGameCallUrl,
  isPastBattleUrl,
  toGameCall,
  withoutToken,
} from "./game-call.ts";
import { initializeProxy, onCapture } from "./proxy.ts";
import type { CapturedResponse } from "./proxy.ts";

const PAGE = "https://ro16.the-west.ro/game.php";
const CALL = `${PAGE}?window=task&action=add&h=secret`;
const BODY = '{"energy":5}';

/** Just enough of XMLHttpRequest: `send` answers at once with BODY. */
class FakeXhr extends EventTarget {
  response: unknown = null;
  responseText = "";
  responseType: XMLHttpRequestResponseType = "";
  responseURL = "";
  sent: unknown;
  status = 0;

  open(_method: string, url: string): void {
    this.responseURL = new URL(url, PAGE).href;
  }

  send(body?: unknown): void {
    this.sent = body;
    this.status = 200;
    if (this.responseType === "json") {
      this.response = JSON.parse(BODY);
    } else if (this.responseType === "arraybuffer") {
      this.response = new TextEncoder().encode(BODY).buffer;
    } else if (this.responseType === "blob") {
      this.response = new Blob([BODY]);
    } else {
      this.responseText = BODY;
    }
    this.dispatchEvent(new Event("load"));
  }
}

const originals = {
  fetch: globalThis.fetch,
  location: globalThis.location,
  xhr: globalThis.XMLHttpRequest,
};
const captured: CapturedResponse[] = [];

const answer = (url: string): Response => {
  const response = Response.json({ energy: 5 });
  Object.defineProperty(response, "url", { value: url });
  return response;
};

beforeAll(() => {
  Object.assign(globalThis, {
    XMLHttpRequest: FakeXhr,
    fetch: async (input: string | Request) =>
      answer(new URL(input instanceof Request ? input.url : input, PAGE).href),
    location: new URL(PAGE),
  });
  initializeProxy(isGameCallUrl);
  initializeProxy(isGameCallUrl);
  onCapture(() => {
    throw new Error("a broken handler");
  });
  onCapture((data) => {
    captured.push(data);
  });
});

beforeEach(() => {
  captured.length = 0;
});

afterAll(() => {
  Object.assign(globalThis, {
    XMLHttpRequest: originals.xhr,
    fetch: originals.fetch,
    location: originals.location,
  });
});

const sendXhr = (
  url: string,
  responseType: XMLHttpRequestResponseType = "",
  body?: string
): XMLHttpRequest => {
  const xhr = new XMLHttpRequest();
  xhr.open("post", url);
  xhr.responseType = responseType;
  xhr.send(body);
  return xhr;
};

test.each(["", "text", "json", "arraybuffer"] as const)(
  "captures an XHR with response type '%s' once, past a broken handler",
  (responseType) => {
    sendXhr("?window=task&action=add&h=secret", responseType, "jobId=1");
    expect(captured).toHaveLength(1);
    expect(captured[0]).toMatchObject({
      method: "POST",
      request: "jobId=1",
      response: BODY,
      status: 200,
    });
  }
);

test("leaves the XHR itself untouched", () => {
  const xhr = sendXhr(CALL, "", "jobId=1");
  expect(xhr.responseText).toBe(BODY);
  expect((xhr as unknown as FakeXhr).sent).toBe("jobId=1");
});

test("ignores blobs and calls that aren't the game's", () => {
  sendXhr(CALL, "blob");
  sendXhr("/gameservice/chat");
  sendXhr("https://other.test/game.php?window=task");
  expect(captured).toHaveLength(0);
});

test("captures fetch and still gives the page a readable response", async () => {
  const response = await fetch(
    new Request(CALL, { body: "jobId=2", method: "POST" })
  );
  expect(await response.json()).toEqual({ energy: 5 });
  await Bun.sleep(0);
  expect(captured).toHaveLength(1);
  expect(captured[0]).toMatchObject({ method: "POST", request: "jobId=2" });
});

test("a game call never carries the session token", () => {
  sendXhr(CALL, "", "a=1&h=secret");
  const [data] = captured;
  if (data === undefined) {
    throw new Error("Nothing was captured");
  }
  const call = toGameCall(data);
  expect(call).toMatchObject({ action: "add", request: "a=1", window: "task" });
  expect(JSON.stringify(call)).not.toContain("secret");
});

test("knows the address of a fort's map on the page's own host only", () => {
  const path = "/gameservice/getfortmap/12";
  expect(fortMapIdOf(new URL(path, PAGE))).toBe(12);
  expect(fortMapIdOf(new URL(`https://other.test${path}`))).toBeNull();
  expect(fortMapIdOf(new URL("/gameservice/getfortmap/", PAGE))).toBeNull();
  expect(fortMapIdOf(new URL("/gameservice/getfortfog/12", PAGE))).toBeNull();
  expect(fortMapIdOf(new URL(CALL))).toBeNull();
});

test("tells the results of one past battle from the list of them", () => {
  const list = `${PAGE}?window=fort_battleresultpage`;
  expect(isPastBattleUrl(new URL(`${list}&mode=get_battle`))).toBe(true);
  expect(isPastBattleUrl(new URL(list))).toBe(false);
  expect(isPastBattleUrl(new URL(CALL))).toBe(false);
});

test("a body without a token is kept exactly", () => {
  expect(withoutToken("q=a%20b")).toBe("q=a%20b");
});
