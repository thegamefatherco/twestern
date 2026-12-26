import { searchOutfit } from "@western/inventory/find-outfit";
import type {
  FoundOutfit,
  OutfitRequest,
  SuggestedSet,
} from "@western/inventory/find-outfit";

/** Two answers to each request: the outfit first, because the suggestions take longer. */
export type SearchAnswer =
  | { outfit: FoundOutfit; type: "outfit" }
  /** `null` when looking for them failed. */
  | { suggestions: SuggestedSet[] | null; type: "suggestions" };

const answer = (message: SearchAnswer): void => {
  // The window's `postMessage`, which TypeScript sees here, needs a target; a worker's doesn't.
  postMessage(message);
};

/** Searches apart from the panel, which would freeze for a second or more otherwise. */
addEventListener("message", ({ data }: MessageEvent<OutfitRequest>) => {
  const { found, suggest } = searchOutfit(data);
  answer({ outfit: found, type: "outfit" });
  try {
    answer({ suggestions: suggest(), type: "suggestions" });
  } catch (error) {
    console.error("[western] Could not look for more sets", error);
    answer({ suggestions: null, type: "suggestions" });
  }
});
