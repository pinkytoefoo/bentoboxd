import { z } from "zod";
import { STASH_STATUS } from "@/drizzle/schemas/manga";

export const LIBRARY_PAGE_SIZE = 24;
export const statusLabels = {
  all: "All",
  reading: "Reading",
  completed: "Completed",
  planned: "Planned",
  dropped: "Dropped",
} as const;
export type LibraryFilter = keyof typeof statusLabels;
export const libraryMutationInput = z.object({
  mangaId: z.number().int().positive().max(2147483647),
  status: z.enum(STASH_STATUS).nullable(),
});
export function libraryParams(input: { status?: unknown; page?: unknown }) {
  const status = z
    .enum(["all", ...STASH_STATUS])
    .catch("all")
    .parse(input.status);
  const page =
    typeof input.page === "string" && /^\d+$/.test(input.page)
      ? Number(input.page)
      : 1;
  return { status, page: Number.isSafeInteger(page) && page > 0 ? page : 1 };
}
export function libraryHref(status: LibraryFilter = "all", page = 1) {
  const query = new URLSearchParams();
  if (status !== "all") query.set("status", status);
  if (page > 1) query.set("page", String(page));
  return `/library${query.size ? `?${query}` : ""}`;
}
