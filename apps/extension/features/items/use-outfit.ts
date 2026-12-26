import type {
  FoundOutfit,
  OutfitRequest,
  SuggestedSet,
} from "@western/inventory/find-outfit";
import { useEffect, useState } from "react";

import type { SearchAnswer } from "./search.worker.ts";

/** Sets that would help: "searching" until they are there. */
export type Suggestions = SuggestedSet[] | "failed" | "searching";

export type OutfitSearch =
  | { outfit: FoundOutfit; status: "found"; suggestions: Suggestions }
  /** With the last outfit, to show until the new one is there. */
  | {
      outfit: FoundOutfit | null;
      status: "searching";
      suggestions: Suggestions;
    }
  | { status: "failed" };

interface Answer {
  /** `null` when the search failed. */
  outfit: FoundOutfit | null;
  request: OutfitRequest;
  suggestions: Suggestions;
}

/**
 * Searches in a worker, again for each new request object. A new request stops the search before
 * it, so an old answer never replaces a newer one.
 */
export const useOutfit = (request: OutfitRequest): OutfitSearch => {
  const [answer, setAnswer] = useState<Answer | null>(null);

  useEffect(() => {
    const worker = new Worker(new URL("search.worker.ts", import.meta.url), {
      type: "module",
    });
    worker.addEventListener(
      "message",
      ({ data }: MessageEvent<SearchAnswer>) => {
        if (data.type === "outfit") {
          setAnswer({
            outfit: data.outfit,
            request,
            suggestions: "searching",
          });
          return;
        }
        const suggestions = data.suggestions ?? "failed";
        setAnswer((current) =>
          current?.request === request ? { ...current, suggestions } : current
        );
      }
    );
    worker.addEventListener("error", (event) => {
      console.error("[western] Could not find an outfit", event.message);
      setAnswer({ outfit: null, request, suggestions: "failed" });
    });
    // oxlint-disable-next-line unicorn/require-post-message-target-origin -- Only windows have one.
    worker.postMessage(request);
    return () => {
      worker.terminate();
    };
  }, [request]);

  if (answer?.request !== request) {
    return {
      outfit: answer?.outfit ?? null,
      status: "searching",
      suggestions: answer?.suggestions ?? "searching",
    };
  }
  return answer.outfit === null
    ? { status: "failed" }
    : {
        outfit: answer.outfit,
        status: "found",
        suggestions: answer.suggestions,
      };
};
