import { z } from "zod";

import { BONUS_KEYS, ROUNDINGS, SKILLS, SLOTS } from "./catalog.ts";
import type { Build, Catalog, Gear } from "./catalog.ts";

const bonusKeySchema = z.enum(BONUS_KEYS);

const bonusSchema = z.union([
  z.tuple([bonusKeySchema, z.number()]),
  z.tuple([bonusKeySchema, z.number(), z.enum(ROUNDINGS)]),
]);

/** Every item that can be worn, and every set. */
export const catalogSchema: z.ZodType<Catalog> = z.object({
  items: z.array(
    z.object({
      bonuses: z.array(bonusSchema),
      characterClass: z.string().optional(),
      damage: z.object({ max: z.number(), min: z.number() }).optional(),
      duelLevel: z.number().optional(),
      iconUrl: z.url({ protocol: /^https$/u }),
      id: z.number(),
      isTradable: z.literal(true).optional(),
      level: z.number(),
      name: z.string(),
      points: z.array(z.tuple([bonusKeySchema, z.number()])),
      sex: z.string().optional(),
      slot: z.enum(SLOTS),
      travelTime: z.number().positive().optional(),
    })
  ),
  sets: z.array(
    z.object({
      items: z.array(z.number()),
      key: z.string(),
      name: z.string(),
      stages: z.array(z.tuple([z.number(), z.array(bonusSchema)])),
    })
  ),
});

const ownedItemSchema = z.object({
  id: z.number(),
  upgrade: z.number().int().min(0),
});

export const gearSchema: z.ZodType<Gear> = z.object({
  owned: z.array(ownedItemSchema),
  worn: z.array(ownedItemSchema),
});

export const buildSchema: z.ZodType<Build> = z.object({
  characterClass: z.string(),
  duelLevel: z.number(),
  healthPerLevel: z.number(),
  healthPerPoint: z.number(),
  level: z.number(),
  levelReductions: z.record(z.string(), z.number()),
  sex: z.string(),
  skills: z.record(z.enum(SKILLS), z.number()),
});
