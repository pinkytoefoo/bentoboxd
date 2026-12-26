import { z } from "zod";
import { CATALOG_REFERENCE_PATTERN } from "@/lib/catalog/reference";

export const ratingInput = z.object({
  reference: z
    .string()
    .max(64)
    .regex(CATALOG_REFERENCE_PATTERN),
  // Integer half-star units: 1 = 0.5 stars, 10 = 5 stars; null removes a rating.
  score: z.number().int().min(1).max(10).nullable(),
});

export function ratingSummary(
  sum: number,
  count: number,
  buckets = Array<number>(10).fill(0)
) {
  return { average: count > 0 ? sum / count / 2 : null, count, buckets };
}
