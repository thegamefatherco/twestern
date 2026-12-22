import { readFetchBody, readRequestBody, readXhrResponse } from "./body.ts";

/**
 * Runs in the page's own JavaScript world and reads a copy of the responses the filter accepts.
 * jQuery and the game's `Ajax` object both go through `XMLHttpRequest`, so they are covered too.
 */

export interface CapturedResponse {
  method: string;
  /** The request body, when it was text. */
  request?: string;
  response: string;
  status: number;
  url: URL;
}

type Handler = (captured: CapturedResponse) => void;

interface OpenedRequest {
  body?: string;
  method: string;
  url: URL | null;
}

/** Gives the body to send instead of a text body. */
type BodyRewriter = (url: URL, body: string) => string;

const handlers = new Set<Handler>();
const openedRequests = new WeakMap<XMLHttpRequest, OpenedRequest>();
let shouldCapture: (url: URL) => boolean = () => false;
let rewriteBody: BodyRewriter = (_url, body) => body;
let isPatched = false;

const toUrl = (value: string | URL): URL | null =>
  URL.canParse(value, location.href) ? new URL(value, location.href) : null;

const emit = (captured: CapturedResponse): void => {
  for (const handler of handlers) {
    try {
      handler(captured);
    } catch (error) {
      console.error("[western] A proxy handler failed", error);
    }
  }
};

/** Subscribes to captured responses; returns the unsubscribe function. */
export const onCapture = (handler: Handler): (() => void) => {
  handlers.add(handler);
  return () => {
    handlers.delete(handler);
  };
};

/** Changes the text bodies of XHR requests before they are sent (the game only uses XHR). */
export const setBodyRewriter = (rewriter: BodyRewriter): void => {
  rewriteBody = rewriter;
};

function onXhrLoad(this: XMLHttpRequest): void {
  const url = toUrl(this.responseURL);
  if (url === null || !shouldCapture(url)) {
    return;
  }
  const response = readXhrResponse(this);
  if (response === undefined) {
    return;
  }
  const opened = openedRequests.get(this);
  emit({
    method: opened?.method ?? "GET",
    request: opened?.body,
    response,
    status: this.status,
    url,
  });
}

const patchXhr = (): void => {
  const { open: originalOpen, send: originalSend } = XMLHttpRequest.prototype;

  XMLHttpRequest.prototype.open = function open(
    this: XMLHttpRequest,
    ...args: Parameters<XMLHttpRequest["open"]>
  ): void {
    openedRequests.set(this, {
      method: String(args[0]).toUpperCase(),
      url: toUrl(args[1]),
    });
    Reflect.apply(originalOpen, this, args);
  } as XMLHttpRequest["open"];

  XMLHttpRequest.prototype.send = function send(
    this: XMLHttpRequest,
    ...args: Parameters<XMLHttpRequest["send"]>
  ): void {
    const opened = openedRequests.get(this);
    let [body] = args;
    if (typeof body === "string" && opened?.url) {
      body = rewriteBody(opened.url, body);
    }
    if (opened !== undefined) {
      opened.body = readRequestBody(body);
    }
    this.addEventListener("load", onXhrLoad, { passive: true });
    originalSend.call(this, body);
  };
};

/** Reads a copy of a fetch response; failures are logged, never thrown at the game. */
const captureFetch = async (
  method: string,
  response: Response,
  request: Promise<string | undefined> | undefined
): Promise<void> => {
  const url = toUrl(response.url);
  if (url === null || !shouldCapture(url)) {
    return;
  }
  try {
    const body = await response.clone().text();
    emit({
      method: method.toUpperCase(),
      request: await request,
      response: body,
      status: response.status,
      url,
    });
  } catch (error) {
    console.error("[western] Could not read a response", error);
  }
};

const patchFetch = (): void => {
  const originalFetch = globalThis.fetch;

  async function patchedFetch(
    this: unknown,
    ...args: Parameters<typeof globalThis.fetch>
  ): Promise<Response> {
    const [input, init] = args;
    const requestUrl = toUrl(input instanceof Request ? input.url : input);
    // Read before the original fetch, which consumes a Request's body.
    const request =
      requestUrl !== null && shouldCapture(requestUrl)
        ? readFetchBody(input, init)
        : undefined;
    const response: Response = await Reflect.apply(originalFetch, this, args);
    const method =
      init?.method ?? (input instanceof Request ? input.method : "GET");
    // The game gets its response right away; the copy is read on the side.
    void captureFetch(method, response, request);
    return response;
  }
  globalThis.fetch = patchedFetch as typeof globalThis.fetch;
};

/** Patches `fetch` and `XMLHttpRequest` once. Only responses `filter` accepts are read. */
export const initializeProxy = (filter: (url: URL) => boolean): void => {
  shouldCapture = filter;
  if (isPatched) {
    return;
  }
  isPatched = true;
  patchXhr();
  patchFetch();
};
