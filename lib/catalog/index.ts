import { unstable_cache } from "next/cache";
import { mangabakaProvider } from "./providers/mangabaka";
import type { MangaProvider, CatalogQuery } from "./contract";
import { parseProviderReference } from "./reference";

// Every additional provider implements MangaProvider; pages never consume raw payloads.
export const catalogProvider: MangaProvider = mangabakaProvider;
// Cache the validated catalog page rather than the upstream response.
const cachedCatalogSearch = unstable_cache(
  (input: CatalogQuery) => catalogProvider.search(input),
  ["mangabaka-search-v1"],
  { revalidate: 300 }
);
export const searchManga = (input: CatalogQuery) =>
  cachedCatalogSearch(input);
export async function getPopularManga(page = 1, perPage = 10) {
  return (await searchManga({ sort: "popular", page, perPage })).items;
}
export async function getTrendingManga(page = 1, perPage = 6) {
  return (await searchManga({ sort: "trending", page, perPage })).items;
}
export function getManga(reference: string) {
  const source = parseProviderReference(reference);
  return source?.provider === "mangabaka"
    ? catalogProvider.findBySource(source)
    : Promise.resolve(null);
}
