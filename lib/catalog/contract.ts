import { type Provider } from "@/drizzle/schema";
import type { MangaDetails } from "@/types/manga";
import type { PublicationStatus } from "@/types/manga";
import type { CatalogGenre } from "./filters";

export type CatalogSource = { provider: Provider; externalId: string };
export type CatalogManga = MangaDetails & {
  /** Provider-qualified public reference, never a database primary key. */
  id: string;
  sources: CatalogSource[];
  attribution: { name: string; url: string };
  scoreSource?: string;
};
export type CatalogPage = {
  items: CatalogManga[];
  page: number;
  hasNextPage: boolean;
};
export type CatalogQuery = {
  query?: string;
  sort?: "popular" | "trending";
  genre?: CatalogGenre;
  status?: PublicationStatus;
  page?: number;
  perPage?: number;
};
export interface MangaProvider {
  readonly name: string;
  search(input: CatalogQuery): Promise<CatalogPage>;
  getById(externalId: string): Promise<CatalogManga | null>;
  findBySource(source: CatalogSource): Promise<CatalogManga | null>;
}

export class CatalogError extends Error {
  constructor(
    message: string,
    public readonly status?: number
  ) {
    super(message);
    this.name = "CatalogError";
  }
}
