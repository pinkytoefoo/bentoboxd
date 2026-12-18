import { createHash } from "node:crypto";
import {
  RegExpMatcher,
  englishDataset,
  englishRecommendedTransformers,
} from "obscenity";

const matcher = new RegExpMatcher({
  ...englishDataset.build(),
  ...englishRecommendedTransformers,
});
export const LINK_THRESHOLD = 4;
export const DUPLICATE_MIN_LENGTH = 20;
export type FlagReason = "profanity" | "duplicate" | "excessive_links";
export const digest = (text: string) =>
  createHash("sha256").update(text).digest("hex");
export const normalizedText = (text: string) =>
  text
    .normalize("NFKC")
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .toLowerCase()
    .replace(/\s+/gu, " ")
    .trim();
export function inspectText(body: string) {
  const normalized = normalizedText(body);
  const links =
    normalized.match(
      /\b(?:https?:\/\/|www\.)[^\s<>()]+|(?<![\w@])(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}(?:[/?#][^\s<>()]*)?/gi
    ) ?? [];
  const reasons: FlagReason[] = [];
  if (matcher.hasMatch(body)) reasons.push("profanity");
  if (links.length >= LINK_THRESHOLD) reasons.push("excessive_links");
  return {
    reasons,
    fingerprint: digest(normalized),
    contentHash: digest(body),
    duplicateEligible: normalized.length >= DUPLICATE_MIN_LENGTH,
  };
}
