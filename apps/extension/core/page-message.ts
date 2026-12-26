import { z } from "zod";

import { PAGE_SOURCE } from "./page-source.ts";

/**
 * The schema of one kind of page message. Apart from page-source.ts, which the scripts in the
 * game's page load: they send messages but don't check them, so they don't need zod.
 */
export const pageMessageOf = <
  const Type extends string,
  Shape extends z.core.$ZodLooseShape,
>(
  type: Type,
  shape: Shape
) =>
  z.object({
    ...shape,
    source: z.literal(PAGE_SOURCE),
    type: z.literal(type),
  });
