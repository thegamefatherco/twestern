/**
 * Every The West market. Other names (.gr, .dk, .se, .org, .us, .co.uk) only redirect to .net,
 * and the-west.com isn't run by InnoGames.
 */
export const GAME_DOMAINS = [
  "the-west.com.br",
  "the-west.com.pt",
  "the-west.cz",
  "the-west.de",
  "the-west.es",
  "the-west.fr",
  "the-west.hu",
  "the-west.it",
  "the-west.net",
  "the-west.nl",
  "the-west.pl",
  "the-west.ro",
  "the-west.ru",
  "the-west.ru.com",
  "the-west.sk",
  "the-werst.net",
] as const;

export const GAME_PATH = "/game.php";

/** Match patterns for the whole market sites. */
export const GAME_HOST_PATTERNS: string[] = GAME_DOMAINS.map(
  (domain) => `*://*.${domain}/*`
);

/** Match patterns for the game page only, so login and forum pages are never touched. */
export const GAME_PAGE_PATTERNS: string[] = GAME_DOMAINS.map(
  (domain) => `*://*.${domain}${GAME_PATH}*`
);

/** The game world's host ("ro16.the-west.ro"), or null when the URL isn't a game page. */
export const gameServerOf = (value: string | undefined): string | null => {
  if (value === undefined || !URL.canParse(value)) {
    return null;
  }
  const { hostname, pathname, protocol } = new URL(value);
  const isGamePage =
    (protocol === "https:" || protocol === "http:") &&
    pathname === GAME_PATH &&
    GAME_DOMAINS.some((domain) => hostname.endsWith(`.${domain}`));
  return isGamePage ? hostname : null;
};
