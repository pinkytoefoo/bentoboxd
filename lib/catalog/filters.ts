import { PublicationStatus } from "@/types/manga";

export const CATALOG_GENRES = {
  action: "Action",
  adventure: "Adventure",
  avant_garde: "Avant-garde",
  boys_love: "Boys’ love",
  comedy: "Comedy",
  drama: "Drama",
  fantasy: "Fantasy",
  gender_bender: "Gender bender",
  girls_love: "Girls’ love",
  gourmet: "Gourmet",
  historical: "Historical",
  horror: "Horror",
  mahou_shoujo: "Magical girl",
  martial_arts: "Martial arts",
  mecha: "Mecha",
  music: "Music",
  mystery: "Mystery",
  psychological: "Psychological",
  romance: "Romance",
  school_life: "School life",
  "sci-fi": "Sci-fi",
  slice_of_life: "Slice of life",
  sports: "Sports",
  supernatural: "Supernatural",
  suspense: "Suspense",
  thriller: "Thriller",
  tragedy: "Tragedy",
} as const;

export type CatalogGenre = keyof typeof CATALOG_GENRES;
export const CATALOG_STATUSES: Record<PublicationStatus, string> = {
  releasing: "Releasing",
  completed: "Completed",
  hiatus: "On hiatus",
  cancelled: "Cancelled",
  upcoming: "Upcoming",
  unknown: "Unknown",
};

export function catalogGenre(value: unknown): CatalogGenre | undefined {
  return typeof value === "string" && Object.hasOwn(CATALOG_GENRES, value)
    ? (value as CatalogGenre)
    : undefined;
}

export function catalogStatus(value: unknown): PublicationStatus | undefined {
  return typeof value === "string" && Object.hasOwn(CATALOG_STATUSES, value)
    ? (value as PublicationStatus)
    : undefined;
}
