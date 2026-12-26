import {
  buildSchema,
  catalogSchema,
  gearSchema,
} from "@western/inventory/catalog-schema";

import { pageMessageOf } from "../../core/page-message.ts";

/** Every item and set of the market, read from the game's own objects. */
export const itemCatalogMessageSchema = pageMessageOf("item-catalog", {
  catalog: catalogSchema,
});

/** What the character owns and wears, and the character without it. */
export const gearMessageSchema = pageMessageOf("gear", {
  build: buildSchema,
  gear: gearSchema,
});
