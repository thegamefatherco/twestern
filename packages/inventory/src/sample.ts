import { SKILLS } from "./catalog.ts";
import type { Build, CatalogItem, CatalogSet, Skill } from "./catalog.ts";

/** Examples for tests. */

export const sampleItem = (
  item: Pick<CatalogItem, "id" | "slot"> & Partial<CatalogItem>
): CatalogItem => ({
  bonuses: [],
  iconUrl: `https://example.innogamescdn.com/${item.id}.png`,
  level: 1,
  name: `Item ${item.id}`,
  points: [],
  ...item,
});

export const sampleSet = (
  set: Pick<CatalogSet, "items" | "key" | "stages">
): CatalogSet => ({ name: `Set ${set.key}`, ...set });

export const sampleBuild = ({
  skills = {},
  ...build
}: Partial<Omit<Build, "skills">> & {
  skills?: Partial<Record<Skill, number>>;
} = {}): Build => ({
  characterClass: "soldier",
  duelLevel: 100,
  healthPerLevel: 10,
  healthPerPoint: 15,
  level: 100,
  levelReductions: { all: 0 },
  sex: "female",
  skills: {
    ...(Object.fromEntries(SKILLS.map((skill) => [skill, 0])) as Record<
      Skill,
      number
    >),
    ...skills,
  },
  ...build,
});
