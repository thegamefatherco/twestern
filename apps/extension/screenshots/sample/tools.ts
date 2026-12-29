import type { PlayerSnapshot } from "@western/player/snapshot-schema";

import type { AlertRule } from "../../features/alerts/rules.ts";
import type { AlertSound } from "../../features/alerts/sound-file.ts";
import type { ShopOffer } from "../../features/shop/read-shop.ts";
import type { ShopChoice, StoredRun } from "../../features/shop/storage.ts";
import type { TasksState } from "../../features/tasks/state.ts";
import type { UpcomingBattle } from "../../features/upcoming-battles/state.ts";
import { ICONS } from "./icons.ts";
import {
  FORT_ID,
  NOW,
  PLAYER_ID,
  PLAYER_LEVEL,
  PLAYER_NAME,
  WORLD_NAME,
  hours,
  minutes,
  seconds,
} from "./world.ts";

/** Made-up data for the tools without a fort battle or items. */

export const PLAYER: PlayerSnapshot = {
  bonds: 412,
  cash: 18_460,
  characterClass: "soldier",
  deposit: 236_900,
  duelLevel: 118,
  energy: { current: 74, max: 130 },
  experience: { current: 412_350, max: 655_000 },
  health: { current: 9840, max: 12_600 },
  id: PLAYER_ID,
  level: PLAYER_LEVEL,
  name: PLAYER_NAME,
  nuggets: 57,
  position: { x: 23_410, y: 8122 },
  townId: 318,
  veteranPoints: 1264,
  world: WORLD_NAME,
};

const HOUR_SECONDS = 3600;

const job = (id: number, name: string, skillPoints: number) => ({
  duration: HOUR_SECONDS,
  id,
  name,
  skillPoints,
});

const costs = { [HOUR_SECONDS]: 12 };

export const TASKS: TasksState = {
  motivations: {
    12: { at: NOW, costs, value: 88 },
    31: { at: NOW, costs, value: 63 },
  },
  tasks: [
    {
      endsAt: NOW + minutes(34),
      iconUrl: ICONS.build,
      job: job(12, "Mending fences", 486),
      queueId: 1,
      startsAt: NOW - minutes(26),
      title: "Mending fences",
      travelTime: 0,
      type: "job",
    },
    {
      endsAt: NOW + minutes(106),
      iconUrl: ICONS.dig,
      job: job(31, "Digging wells", 352),
      queueId: 2,
      startsAt: NOW + minutes(46),
      title: "Digging wells",
      travelTime: 720,
      type: "job",
    },
    {
      endsAt: NOW + minutes(171),
      iconUrl: ICONS.harvest,
      job: job(44, "Bringing in the hay", 410),
      queueId: 3,
      startsAt: NOW + minutes(111),
      title: "Bringing in the hay",
      travelTime: 300,
      type: "job",
    },
    {
      endsAt: NOW + hours(11),
      iconUrl: ICONS.sleep,
      queueId: 4,
      startsAt: NOW + hours(3),
      title: "Sleep",
      travelTime: 540,
      type: "sleep",
    },
  ],
};

export const ALERTS: AlertRule[] = [
  { id: "queue", isOn: true, kind: "empty-queue" },
  { id: "motivation", isOn: true, kind: "motivation-below", value: 75 },
  {
    id: "battle",
    isOn: true,
    kind: "fort-battle-starts",
    soundId: "bugle",
    value: 60,
  },
  { id: "cash", isOn: true, kind: "cash-reaches", value: 25_000 },
  { id: "health", isOn: false, kind: "health-below", value: 30 },
];

export const SOUNDS: Record<string, AlertSound> = {
  bugle: { dataUrl: "data:audio/wav;base64,", name: "bugle-call.mp3" },
};

export const UPCOMING_BATTLES: UpcomingBattle[] = [
  {
    fortId: FORT_ID,
    name: "Fort Cinder Ridge",
    side: "defense",
    startsAt: NOW + minutes(48),
  },
  {
    fortId: 142,
    name: "Fort Lonesome Pine",
    side: "attack",
    startsAt: NOW + hours(25) + minutes(18),
  },
];

export const SHOP_ITEMS: ShopOffer[] = [
  ["Trail rations", ICONS.food, { bonds: 12, dollar: 450 }],
  ["Strong coffee", ICONS.food, { bonds: 25 }],
  ["Bag of flour", ICONS.harvest, { dollar: 180 }],
  ["Work gloves", ICONS.build, { bonds: 60, veteran: 40 }],
  ["Box of nails", ICONS.build, { dollar: 95 }],
  ["Lucky horseshoe", ICONS.animal, { veteran: 75 }],
  ["Silver button", ICONS.neck, { bonds: 18 }],
  ["Rawhide belt", ICONS.belt, { dollar: 1200 }],
  ["Surveyor's pick", ICONS.dig, { bonds: 140 }],
  ["Riding boots", ICONS.foot, { veteran: 160 }],
].map(([name, iconUrl, prices], index) => ({
  iconUrl: iconUrl as string,
  id: 900_000 + index,
  left: null,
  name: name as string,
  prices: prices as ShopOffer["prices"],
}));

const RATIONS_ID = 900_000;

export const SHOP_CHOICE: ShopChoice = {
  amount: 30,
  currency: "bonds",
  itemId: RATIONS_ID,
};

export const SHOP_RUN: StoredRun = {
  amount: 30,
  batchSize: 10,
  bought: 17,
  currency: "bonds",
  itemId: RATIONS_ID,
  message: null,
  nextAt: NOW + seconds(2),
  outcome: null,
  updatedAt: NOW,
};
