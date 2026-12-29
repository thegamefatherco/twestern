import { toFumadocsSource } from "@fumadocs/astro/source";
import { getCollection } from "astro:content";
import { llms, loader } from "fumadocs-core/source";

import { docsRoute, withBase } from "./shared";

export const source = loader({
  source: toFumadocsSource(
    await getCollection("docs"),
    await getCollection("meta")
  ),
  baseUrl: docsRoute,
});

/** The Markdown links of a page to other pages. */
const PAGE_LINKS = /\]\((?<href>\/docs[^)]*)\)/gu;
/** In text, what a picture shows is enough. */
const PICTURES = /<Screenshot\b[^>]*?\balt="(?<alt>[^"]*)"[^>]*\/>/gu;

export const docsLlms = llms(source, {
  renderPage: async (page) => {
    const text = await page.data.getText("processed");
    return `# ${page.data.title} (${withBase(page.url)})

${text
  .replaceAll(PAGE_LINKS, (_, href: string) => `](${withBase(href)})`)
  .replaceAll(PICTURES, (_, alt: string) => `(Picture: ${alt})`)}`;
  },
  renderUrl: ({ url }) => withBase(url),
});
