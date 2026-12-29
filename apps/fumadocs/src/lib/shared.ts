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

const BASE = import.meta.env.BASE_URL.replace(/\/$/u, "");

/**
 * An address of this site with the path the site is served under. Fumadocs and the pages only know
 * plain ones, such as "/docs/guide"; links to elsewhere and to a heading stay as they are.
 */
export const withBase = (href: string): string =>
  href.startsWith("/") && !href.startsWith("//") ? `${BASE}${href}` : href;

/** The opposite of `withBase`. */
export const withoutBase = (pathname: string): string =>
  pathname === BASE || pathname.startsWith(`${BASE}/`)
    ? pathname.slice(BASE.length) || "/"
    : pathname;

const getImageUrl = createGetUrl(docsImageRoute);

export function getPageImageUrl(page: { slugs: string[]; locale?: string }) {
  const segments = [...page.slugs, "image.webp"];

  return { segments, url: getImageUrl(segments, page.locale) };
}
