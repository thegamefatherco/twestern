/** A request body as text, or `undefined` for one that isn't text (form data, streams, binary). */
export const readRequestBody = (body?: unknown): string | undefined =>
  typeof body === "string" || body instanceof URLSearchParams
    ? String(body)
    : undefined;

/**
 * A fetch call's body (`init.body`, else a clone of the `Request`). Call it before the original
 * fetch, which consumes the request. Never rejects.
 */
export const readFetchBody = async (
  input: unknown,
  init?: { body?: unknown }
): Promise<string | undefined> => {
  if (init?.body !== undefined && init.body !== null) {
    return readRequestBody(init.body);
  }
  try {
    if (input instanceof Request && input.body !== null) {
      return await input.clone().text();
    }
  } catch {
    // An unreadable body is left out; the request itself is never affected.
  }
  return undefined;
};

/** A finished XHR's response as text, or `undefined` for blobs, documents and empty responses. */
export const readXhrResponse = (xhr: XMLHttpRequest): string | undefined => {
  switch (xhr.responseType) {
    case "":
    case "text": {
      return xhr.responseText;
    }
    case "json": {
      return xhr.response === null ? undefined : JSON.stringify(xhr.response);
    }
    case "arraybuffer": {
      return xhr.response === null
        ? undefined
        : new TextDecoder().decode(xhr.response as ArrayBuffer);
    }
    default: {
      return undefined;
    }
  }
};
