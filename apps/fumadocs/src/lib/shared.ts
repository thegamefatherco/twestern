import { createGetUrl } from "fumadocs-core/source";

export const appName = "Western";
export const appDescription =
  "Tools for The West in a side panel next to the game.";
export const docsRoute = "/docs";
export const docsImageRoute = "/og/docs";

export const gitConfig = {
  user: "thegamefatherco",
  repo: "twestern",
  branch: "main",
  /** The site is one app of a monorepo, so links to its pages need the path from the root. */
  contentPath: "apps/fumadocs/content/docs",
};

const getImageUrl = createGetUrl(docsImageRoute);

export function getPageImageUrl(page: { slugs: string[]; locale?: string }) {
  const segments = [...page.slugs, "image.webp"];

  return { segments, url: getImageUrl(segments, page.locale) };
}
