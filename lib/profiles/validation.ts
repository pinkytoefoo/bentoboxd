import { z } from "zod";
import { CATALOG_REFERENCE_PATTERN } from "@/lib/catalog/reference";

const reference = z
  .string()
  .max(64)
  .regex(CATALOG_REFERENCE_PATTERN);
export const profileInput = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, "Enter a display name.")
    .max(60, "Use 60 characters or fewer for your name."),
  bio: z.string().trim().max(500, "Use 500 characters or fewer for your bio."),
  // Omitted means keep the current avatar; null explicitly removes it.
  avatar: z.string().max(280000).nullable().optional(),
  pins: z
    .array(reference)
    .max(4, "You can pin up to four manga.")
    .refine(
      (items) => new Set(items).size === items.length,
      "Each pinned manga must be different."
    ),
});

export function discordAvatar(value: string | null | undefined) {
  if (!value || value.length > 512) return null;
  try {
    const url = new URL(value);
    if (
      url.origin === "https://cdn.discordapp.com" &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash &&
      /^\/(?:avatars\/\d{17,20}\/(?:a_)?[a-f0-9]{32}\.(?:png|gif)|embed\/avatars\/[0-5]\.png)$/.test(
        url.pathname
      )
    ) {
      return url.href;
    }
  } catch {
    return null;
  }
  return null;
}

export function validAvatar(value: string) {
  const match =
    /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) return false;
  const data = Buffer.from(match[2], "base64");
  if (
    data.length < 12 ||
    data.length > 200000 ||
    data.toString("base64") !== match[2]
  )
    return false;
  if (match[1] === "png")
    return data
      .subarray(0, 8)
      .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (match[1] === "jpeg")
    return data[0] === 255 && data[1] === 216 && data[2] === 255;
  return (
    data.toString("ascii", 0, 4) === "RIFF" &&
    data.toString("ascii", 8, 12) === "WEBP"
  );
}
