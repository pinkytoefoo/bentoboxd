import type { Provider } from "@/drizzle/schema";

export const CATALOG_REFERENCE_PATTERN = /^[1-9]\d*$/;

const providerReferencePattern = /^([1-9]\d*)$/;

export function parseProviderReference(reference: string) {
  const match = providerReferencePattern.exec(reference);
  if (!match) return null;
  return { provider: "mangabaka" as Provider, externalId: match[1] };
}
