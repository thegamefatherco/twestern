/**
 * Checks the links of the built site: `astro build` doesn't. Fails on an address that isn't there,
 * a heading that isn't there, and one without the path the site is served under.
 */
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";

import config from "../astro.config.mjs";

const DIST = path.resolve(import.meta.dirname, "../dist");
const BASE = (config.base ?? "").replace(/\/$/u, "");
const { origin: ORIGIN } = new URL(config.site ?? "http://localhost");

/** Links and pictures in the HTML, and the picture that other sites show for a page. */
const HTML_LINKS =
  /\s(?:href|src)="(?<link>[^"]*)"|property="og:image" content="(?<image>[^"]*)"/gu;
const MARKDOWN_LINKS = /\]\((?<link>\/[^)\s]*)\)/gu;
const IDS = /\sid="(?<id>[^"]*)"/gu;
/** Examples in the text, which aren't links. */
const CODE = /<code[\s>].*?<\/code>|<pre[\s>].*?<\/pre>/gsu;

const decode = (text: string): string =>
  text.replaceAll("&#38;", "&").replaceAll("&amp;", "&");

const entries = await readdir(DIST, { recursive: true, withFileTypes: true });
const files = new Set(
  entries
    .filter((entry) => entry.isFile())
    .map((entry) =>
      path
        .relative(DIST, path.join(entry.parentPath, entry.name))
        .replaceAll(path.sep, "/")
    )
);

/** The file an address shows, as GitHub Pages finds it. */
const fileOf = (pathname: string): string | undefined => {
  const file = decodeURI(pathname).replace(/^\/|\/$/gu, "");
  return [file, `${file}/index.html`.replace(/^\//u, "")].find((name) =>
    files.has(name)
  );
};

const texts = new Map<string, string>();
for (const file of files) {
  if (/\.(?:html|md|txt)$/u.test(file)) {
    texts.set(file, await readFile(path.join(DIST, file), "utf-8"));
  }
}

const idsOf = (html: string): Set<string | undefined> =>
  new Set([...html.matchAll(IDS)].map(({ groups }) => groups?.id));
const ids = new Map(
  [...texts].map(([file, text]) => [file, idsOf(text)] as const)
);

/** What is wrong with a link in a file, or null. */
const problemOf = (file: string, link: string): string | null => {
  const page = `${ORIGIN}${BASE}/${file.replace(/index\.html$/u, "")}`;
  if (!URL.canParse(link, page)) {
    return "isn't an address";
  }
  const { hash, origin, pathname } = new URL(link, page);
  if (origin !== ORIGIN) {
    return null;
  }
  if (pathname !== BASE && !pathname.startsWith(`${BASE}/`)) {
    return `is outside ${BASE}`;
  }
  const target = fileOf(pathname.slice(BASE.length));
  if (target === undefined) {
    return "isn't there";
  }
  const id = decodeURIComponent(hash.slice(1));
  return id === "" || !target.endsWith(".html") || ids.get(target)?.has(id)
    ? null
    : "has no such heading";
};

const linksOf = (file: string, text: string): Set<string> => {
  const matches = file.endsWith(".html")
    ? text.replaceAll(CODE, "").matchAll(HTML_LINKS)
    : text.matchAll(MARKDOWN_LINKS);
  return new Set(
    [...matches].map(({ groups }) =>
      decode(groups?.link ?? groups?.image ?? "")
    )
  );
};

let checked = 0;
const problems: string[] = [];
for (const [file, text] of texts) {
  for (const link of linksOf(file, text)) {
    const problem = problemOf(file, link);
    checked += 1;
    if (problem !== null) {
      problems.push(`${file}: ${link} ${problem}`);
    }
  }
}

if (problems.length > 0) {
  console.error(problems.join("\n"));
  process.exitCode = 1;
}
console.log(`${checked} links, ${problems.length} broken`);
