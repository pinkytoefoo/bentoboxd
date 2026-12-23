import { unstable_cache } from "next/cache";
import {
  mangabakaProvider,
  mangaBakaSearchParams,
  searchMangaBaka,
} from "./providers/mangabaka";
import type { MangaProvider, CatalogQuery } from "./contract";

// Every additional provider implements MangaProvider; pages never consume raw payloads.
export const catalogProvider: MangaProvider = mangabakaProvider;
// Cache the validated catalog page rather than the upstream response.
const cachedMangaBakaSearch = unstable_cache(
  searchMangaBaka,
  ["mangabaka-search-v1"],
  { revalidate: 300 }
);
export const searchManga = (input: CatalogQuery) =>
  cachedMangaBakaSearch(mangaBakaSearchParams(input));
export async function getPopularManga(page = 1, perPage = 10) {
  return (await searchManga({ sort: "popular", page, perPage })).items;
}
export async function getTrendingManga(page = 1, perPage = 6) {
  return (await searchManga({ sort: "trending", page, perPage })).items;
}
export function getManga(reference: string) {
  const match = /^(mangabaka)-([1-9]\d*)$/.exec(reference);
  return match ? catalogProvider.getById(match[2]) : Promise.resolve(null);
}
