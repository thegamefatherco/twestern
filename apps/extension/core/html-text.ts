const LINE_BREAKS = /<br\s*\/?>/giu;
const EDGE_SEPARATORS = /^[\s·]+|[\s·]+$/gu;

/** The text of the game's HTML, which can hold other players' names. Needs a DOM. */
export const htmlToText = (html: string): string => {
  const { body } = new DOMParser().parseFromString(
    html.replaceAll(LINE_BREAKS, " · "),
    "text/html"
  );
  return (body.textContent ?? "").replaceAll(EDGE_SEPARATORS, "");
};
