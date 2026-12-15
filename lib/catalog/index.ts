import { mangabakaProvider } from "./providers/mangabaka";
import type { MangaProvider, CatalogQuery } from "./contract";

// Every additional provider implements MangaProvider; pages never consume raw payloads.
export const catalogProvider: MangaProvider = mangabakaProvider;
export const searchManga = (input: CatalogQuery) =>
  catalogProvider.search(input);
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
