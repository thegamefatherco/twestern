import { z } from "zod";

import { pageMessageOf } from "../../core/page-message.ts";
import { MAX_AMOUNT, SHOP_CURRENCIES } from "./order.ts";
import { RUN_OUTCOMES } from "./purchase.ts";

/** Far more than the shop sells. */
const MAX_OFFERS = 5000;

const itemIdSchema = z.number().int().positive();
const priceSchema = z.number().positive().optional();

const shopOfferSchema = z.object({
  /** An item without an icon that can be shown is still for sale. */
  iconUrl: z
    .url({ protocol: /^https$/u })
    .nullable()
    .catch(null),
  id: itemIdSchema,
  left: z.number().int().positive().nullable(),
  name: z.string(),
  prices: z.object({
    bonds: priceSchema,
    dollar: priceSchema,
    veteran: priceSchema,
  }),
});

/** What the Union Pacific shop sells; `null` until it is opened. */
export const shopItemsMessageSchema = pageMessageOf("shop-items", {
  items: z.array(shopOfferSchema).max(MAX_OFFERS).nullable(),
});

const amountSchema = z.number().int().max(MAX_AMOUNT);

const shopRunSchema = z.object({
  amount: amountSchema.positive(),
  batchSize: amountSchema.positive(),
  bought: amountSchema.nonnegative(),
  currency: z.enum(SHOP_CURRENCIES),
  itemId: itemIdSchema,
  message: z.string().nullable(),
  nextAt: z.number().nullable(),
  outcome: z.enum(RUN_OUTCOMES).nullable(),
});

/** How far an order is; `null` when the page was loaded again. */
export const shopRunMessageSchema = pageMessageOf("shop-run", {
  run: shopRunSchema.nullable(),
});
