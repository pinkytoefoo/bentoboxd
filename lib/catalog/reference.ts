import type { Provider } from "@/drizzle/schema";

// Legacy MangaBaka references remain valid alongside the default AniList IDs.
export const CATALOG_REFERENCE_PATTERN =
  /^(?:(?:mangabaka|anilist)-)?[1-9]\d*$/;

const providerReferencePattern = /^(mangabaka|anilist)-([1-9]\d*)$/;

export function parseProviderReference(reference: string) {
  const match = providerReferencePattern.exec(reference);
  if (!match) return null;
  return { provider: match[1] as Provider, externalId: match[2] };
}
