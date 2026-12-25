import { z } from "zod";

/** The game sometimes sends numbers as strings. */
export const numeric = z
  .union([z.number(), z.string().min(1)])
  .pipe(z.coerce.number());

/** A body as JSON, or null when it isn't any: the schemas then reject it. */
export const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};
