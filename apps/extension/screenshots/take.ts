/**
 * Takes the pictures of the player guide: `bun run screenshots`, or with names for only those.
 * Nothing in them is real, and the game isn't needed. See `sample/` for what they show.
 */
import path from "node:path";

import type { Locator, Page } from "playwright";

import type { FortBattlesState } from "../features/fort-battle/state.ts";
import { battleWindowUid } from "../features/fort-battle/window-uid.ts";
import { withExtensions } from "./browser.ts";
import type { Extension, Shell, Stored } from "./browser.ts";
import {
  FINISHED_BATTLE_ID,
  FORT_MAP,
  FORT_PLACE,
  LIVE_BATTLE,
  LIVE_BATTLE_ID,
  RESULTS,
  SAVED_BATTLES,
  WAITING_PLAYERS,
} from "./sample/battle.ts";
import { BUILD, CATALOG, GEAR, STATS_CHOICES } from "./sample/items.ts";
import { TEAM, TEAM_CODE } from "./sample/team.ts";
import {
  ALERTS,
  PLAYER,
  SHOP_CHOICE,
  SHOP_ITEMS,
  SHOP_RUN,
  SOUNDS,
  TASKS,
  UPCOMING_BATTLES,
} from "./sample/tools.ts";
import {
  FORT_ID,
  MARKET,
  NOW,
  SERVER,
  minutes,
  seconds,
} from "./sample/world.ts";

const PICTURES = path.resolve(
  import.meta.dirname,
  "../../fumadocs/content/docs/guide/images"
);
const QUALITY = 90;
const BROWSERS = 3;

const VIEWPORTS: Readonly<Record<Shell, { height: number; width: number }>> = {
  panel: { height: 1400, width: 400 },
  tab: { height: 900, width: 1360 },
};
/** Room around a part of the page: less than there is between two parts. */
const MARGIN = 6;
/** For what fades or slides in, although the pages are told not to. */
const SETTLE_MS = 400;

interface Area {
  height: number;
  width: number;
  x: number;
  y: number;
}

interface Picture {
  /** What to show of the page: from the first of these to the last. All of it when left out. */
  crop?: (page: Page) => Locator[];
  local?: Record<string, unknown>;
  name: string;
  /** Goes to what the picture is about. */
  prepare?: (page: Page) => Promise<void>;
  session?: Record<string, unknown>;
  shell: Shell;
  tool: string;
  viewport?: { height: number; width: number };
}

const LIMITS = { attack: 42, defense: 40 };
const UID = battleWindowUid(FORT_ID, false);

const WAITING: FortBattlesState = [
  {
    map: FORT_MAP,
    uid: UID,
    view: {
      fort: FORT_PLACE,
      limits: LIMITS,
      ownSide: "defense",
      ownTarget: null,
      players: WAITING_PLAYERS,
      stage: "waiting",
      startsAt: NOW + minutes(48),
    },
  },
];
const LIVE: FortBattlesState = [
  {
    map: FORT_MAP,
    uid: UID,
    view: { battle: LIVE_BATTLE, savedId: LIVE_BATTLE_ID, stage: "live" },
  },
];
const FINISHED: FortBattlesState = [
  {
    map: FORT_MAP,
    uid: "cemetery",
    view: { results: RESULTS, savedId: FINISHED_BATTLE_ID, stage: "results" },
  },
];

const here = (value: unknown) => ({ [SERVER]: value });
const battle = (state: FortBattlesState) => ({ "fort-battles": here(state) });
const TEAM_LOCAL = { "fort-team-codes": here(TEAM_CODE) };
const TEAM_SESSION = { ...battle(LIVE), "fort-team": here(TEAM) };
const MAP_VIEW = { "fort-battle-layout": { mapShare: 48, view: "map" } };

const BASE: Stored = {
  battles: SAVED_BATTLES,
  local: {
    "alert-sounds": SOUNDS,
    alerts: here(ALERTS),
    gear: here({ build: BUILD, gear: GEAR }),
    "item-finder": here(STATS_CHOICES),
    players: here(PLAYER),
    "shop-choice": here(SHOP_CHOICE),
    tasks: here(TASKS),
    "upcoming-battles": here(UPCOMING_BATTLES),
  },
  session: {
    ...battle(LIVE),
    "item-catalogs": {
      [MARKET]: { json: JSON.stringify(CATALOG), savedAt: NOW },
    },
    shop: here({ items: SHOP_ITEMS, run: null }),
  },
};

const button = (page: Page, name: string): Locator =>
  page.getByRole("button", { exact: true, name });
const section = (page: Page, name: string): Locator =>
  page.locator("section").filter({
    has: page.getByRole("heading", { exact: true, name }),
  });
const mapOf = (page: Page): Locator =>
  page.getByRole("button", { name: /^Map of the fort/u });
/** The map and what is next to it, without the sides and buttons above. */
const layoutOf = (page: Page): Locator =>
  page.locator("[data-layout='wide']").first();
const teamOf = (page: Page): Locator =>
  page.getByRole("region", { name: "Your team" });
const playerInTable = (page: Page, name: string): Locator =>
  page.getByRole("row").filter({ hasText: name }).first();

/** The middle of a cell on the map. */
const pointOfCell = async (page: Page, cell: number) => {
  const box = await mapOf(page).boundingBox();
  if (box === null) {
    throw new Error("The map isn't there");
  }
  const { height, width } = FORT_MAP;
  return {
    x: box.x + ((cell % width) + 0.5) * (box.width / width),
    y: box.y + (Math.floor(cell / width) + 0.5) * (box.height / height),
  };
};

/** Someone with much to show: a defender who still stands, and did the most damage. */
const [STAR] = LIVE_BATTLE.players
  .filter(({ health, side }) => side === "defense" && health > 0)
  .toSorted((a, b) => b.damageDealt - a.damageDealt);
if (STAR === undefined) {
  throw new Error("No defender is standing");
}

const pickStar = async (page: Page): Promise<void> => {
  const { x, y } = await pointOfCell(page, STAR.cell);
  await page.mouse.click(x, y);
  await button(page, "Track").waitFor();
};

const PANEL_TOOLS: Picture[] = [
  { name: "player", shell: "panel", tool: "player" },
  {
    name: "tool-menu",
    prepare: async (page) => {
      await button(page, "Player").click();
      await page.getByRole("menuitemradio").first().waitFor();
    },
    shell: "panel",
    tool: "player",
    viewport: { height: 500, width: 400 },
  },
  { name: "tasks", shell: "panel", tool: "tasks" },
  { name: "settings", shell: "panel", tool: "settings" },
  {
    crop: (page) => [page.locator("header"), section(page, "Your stats")],
    name: "items-choices",
    prepare: async (page) => {
      await section(page, "Set bonuses").waitFor();
    },
    shell: "panel",
    tool: "items",
  },
  {
    crop: (page) => [section(page, "Items"), section(page, "Set bonuses")],
    name: "items-outfit",
    prepare: async (page) => {
      await section(page, "Set bonuses").waitFor();
    },
    shell: "panel",
    tool: "items",
    viewport: { height: 2400, width: 400 },
  },
  {
    crop: (page) => [section(page, "Sets that would help")],
    name: "items-sets",
    prepare: async (page) => {
      await page.getByText("You are missing items").waitFor();
    },
    shell: "panel",
    tool: "items",
    viewport: { height: 2400, width: 400 },
  },
  {
    crop: (page) => [page.locator("header"), section(page, "In the battle")],
    local: { "item-finder": here({ ...STATS_CHOICES, goal: "fort" }) },
    name: "items-fort",
    prepare: async (page) => {
      await section(page, "In the battle").waitFor();
    },
    shell: "panel",
    tool: "items",
  },
  { name: "shop-order", shell: "panel", tool: "shop" },
  {
    crop: (page) => [page.locator("header"), button(page, "Buy…")],
    // Whole numbers: number fields show others with the comma or point of the computer.
    local: {
      "shop-pacing": {
        batchPause: { max: seconds(40), min: seconds(20) },
        batchSize: 10,
        itemPause: { max: seconds(4), min: seconds(2) },
      },
    },
    name: "shop-pauses",
    prepare: async (page) => {
      await page.locator("summary", { hasText: "Pauses" }).click();
    },
    shell: "panel",
    tool: "shop",
  },
  {
    crop: (page) => [
      page.locator("header"),
      page.getByRole("region", { name: "Your order" }),
    ],
    name: "shop-running",
    session: { shop: here({ items: SHOP_ITEMS, run: SHOP_RUN }) },
    shell: "panel",
    tool: "shop",
  },
  { name: "alerts", shell: "panel", tool: "alerts" },
  {
    local: { alerts: {}, "upcoming-battles": {} },
    name: "alerts-add",
    prepare: async (page) => {
      await button(page, "Add alert").click();
      await page.getByRole("menuitem").first().waitFor();
    },
    shell: "panel",
    tool: "alerts",
    viewport: { height: 880, width: 400 },
  },
  {
    local: { alerts: {}, "upcoming-battles": {} },
    name: "alerts-value",
    prepare: async (page) => {
      await button(page, "Add alert").click();
      await page.getByRole("menuitem", { name: "Cash reaches" }).click();
      await button(page, "Cancel").waitFor();
    },
    shell: "panel",
    tool: "alerts",
  },
  {
    crop: (page) => [section(page, "Your fort battles")],
    name: "fort-upcoming",
    shell: "panel",
    tool: "alerts",
  },
];

const FORT_BATTLES: Picture[] = [
  {
    name: "fort-waiting",
    prepare: async (page) => {
      await page.getByRole("tab", { name: "Players" }).click();
    },
    session: battle(WAITING),
    shell: "tab",
    tool: "fort-battle",
  },
  { name: "fort-live", shell: "tab", tool: "fort-battle" },
  {
    name: "fort-results",
    prepare: async (page) => {
      await page.getByRole("tab", { name: "Players" }).click();
    },
    session: battle(FINISHED),
    shell: "tab",
    tool: "fort-battle",
  },
  {
    name: "fort-panel",
    shell: "panel",
    tool: "fort-battle",
    viewport: { height: 1000, width: 400 },
  },
  {
    crop: (page) => [page.getByText("Labels", { exact: true }), mapOf(page)],
    name: "fort-map",
    shell: "tab",
    tool: "fort-battle",
  },
  {
    crop: (page) => [layoutOf(page)],
    local: MAP_VIEW,
    name: "fort-player",
    prepare: pickStar,
    shell: "tab",
    tool: "fort-battle",
  },
  {
    crop: (page) => [layoutOf(page)],
    local: MAP_VIEW,
    name: "fort-action",
    prepare: async (page) => {
      await page.getByRole("row").filter({ hasText: "Hit" }).nth(4).hover();
    },
    shell: "tab",
    tool: "fort-battle",
  },
  {
    crop: (page) => [layoutOf(page)],
    local: MAP_VIEW,
    name: "fort-track",
    prepare: async (page) => {
      await pickStar(page);
      await button(page, "Track").click();
    },
    shell: "tab",
    tool: "fort-battle",
  },
  {
    crop: (page) => [
      page.getByText("Labels", { exact: true }),
      mapOf(page),
      page.getByText("The fuller a marker"),
    ],
    local: {
      "fort-heat-options": {
        isOn: true,
        measure: "taken",
        range: "until",
        side: null,
      },
    },
    name: "fort-heatmap",
    shell: "tab",
    tool: "fort-battle",
  },
  {
    name: "fort-saved",
    prepare: async (page) => {
      await button(page, "Saved battles").click();
      await section(page, "Saved battles").waitFor();
    },
    shell: "tab",
    tool: "fort-battle",
    viewport: { height: 350, width: 960 },
  },
  {
    crop: (page) => [button(page, "Play"), page.getByText(/missing/iu).first()],
    name: "fort-replay",
    prepare: async (page) => {
      await button(page, "Saved battles").click();
      await page
        .getByRole("button", { name: /^Open the battle/u })
        .last()
        .click();
      await page
        .getByText(/missing/iu)
        .first()
        .waitFor();
    },
    shell: "tab",
    tool: "fort-battle",
  },
  {
    crop: (page) => [teamOf(page)],
    name: "team-create",
    shell: "tab",
    tool: "fort-battle",
    viewport: { height: 900, width: 760 },
  },
  {
    crop: (page) => [teamOf(page), layoutOf(page)],
    local: { ...TEAM_LOCAL, ...MAP_VIEW },
    name: "team",
    prepare: pickStar,
    session: TEAM_SESSION,
    shell: "tab",
    tool: "fort-battle",
  },
  {
    crop: (page) => [teamOf(page), layoutOf(page)],
    local: { ...TEAM_LOCAL, ...MAP_VIEW },
    name: "team-plan",
    prepare: async (page) => {
      await pickStar(page);
      await button(page, "Plan move").click();
    },
    session: TEAM_SESSION,
    shell: "tab",
    tool: "fort-battle",
  },
  {
    local: { "fort-battle-layout": { mapShare: 40, view: "table" } },
    name: "fort-table",
    prepare: async (page) => {
      await playerInTable(page, STAR.name).hover();
    },
    shell: "tab",
    tool: "fort-battle",
  },
];

const boxOf = async (part: Locator): Promise<Area> => {
  const box = await part.boundingBox();
  if (box === null) {
    throw new Error(`Nothing to show for ${part}`);
  }
  return box;
};

/** The smallest area with all parts in it, and a little room. */
const areaOf = async (page: Page, parts: Locator[]): Promise<Area> => {
  const boxes = await Promise.all(parts.map(boxOf));
  const { height, width } = page.viewportSize() ?? VIEWPORTS.tab;
  const x = Math.max(0, Math.min(...boxes.map((box) => box.x)) - MARGIN);
  const y = Math.max(0, Math.min(...boxes.map((box) => box.y)) - MARGIN);
  const right = Math.max(...boxes.map((box) => box.x + box.width)) + MARGIN;
  const bottom = Math.max(...boxes.map((box) => box.y + box.height)) + MARGIN;
  return {
    height: Math.min(height, bottom) - y,
    width: Math.min(width, right) - x,
    x,
    y,
  };
};

/** A panel is as high as the browser, but its tool can be shorter. */
const wholeOf = async (page: Page): Promise<Area> => {
  const { height, width } = page.viewportSize() ?? VIEWPORTS.panel;
  const main = await boxOf(page.locator("main"));
  return { height: Math.min(height, main.y + main.height), width, x: 0, y: 0 };
};

const save = async (page: Page, name: string, clip: Area): Promise<void> => {
  await page.screenshot({
    clip,
    path: path.join(PICTURES, `${name}.webp`),
    quality: QUALITY,
    type: "webp",
  });
};

const take = async (extension: Extension, picture: Picture): Promise<void> => {
  const { crop, local, name, prepare, session, shell, tool, viewport } =
    picture;
  const page = await extension.open({
    shell,
    stored: {
      ...BASE,
      local: { ...BASE.local, ...local },
      session: { ...BASE.session, ...session },
    },
    tool,
    viewport: viewport ?? VIEWPORTS[shell],
  });
  await page.waitForLoadState("networkidle");
  await prepare?.(page);
  await page.waitForTimeout(SETTLE_MS);
  const isWhole = viewport !== undefined || shell === "tab";
  const area =
    crop === undefined
      ? isWhole
        ? { ...(viewport ?? VIEWPORTS[shell]), x: 0, y: 0 }
        : await wholeOf(page)
      : await areaOf(page, crop(page));
  await save(page, name, area);
  await page.close();
};

const INSTALL = "install-chrome";
const INSTALL_AREA: Area = { height: 116, width: 1280, x: 0, y: 0 };

/** Only the top: below it are the extension's folder and an id that changes each time. */
const takeInstall = async (extension: Extension): Promise<void> => {
  const page = await extension.openExtensionsPage();
  await page.locator("#devMode").click();
  await page.waitForTimeout(SETTLE_MS);
  await save(page, INSTALL, INSTALL_AREA);
  await page.close();
};

const names = process.argv.slice(2);
const waiting = [
  ...[...PANEL_TOOLS, ...FORT_BATTLES].map((picture) => ({
    name: picture.name,
    run: (extension: Extension) => take(extension, picture),
  })),
  { name: INSTALL, run: takeInstall },
].filter(({ name }) => names.length === 0 || names.includes(name));

/** Takes one picture after the other, until none is left. */
const work = async (extension: Extension): Promise<void> => {
  for (let next = waiting.shift(); next; next = waiting.shift()) {
    try {
      await next.run(extension);
    } catch (error) {
      console.error(`[western] Could not take ${next.name}`, error);
      process.exitCode = 1;
    }
  }
};

await withExtensions(Math.min(BROWSERS, waiting.length), async (extensions) => {
  await Promise.all(extensions.map(work));
});
