import { asc, eq } from "drizzle-orm";
import { db } from "@/drizzle/db";
import { user } from "@/drizzle/schemas/auth-schema";
import { manga } from "@/drizzle/schemas/manga";
import { profilePin, userProfile } from "@/drizzle/schemas/profile";
import { discordAvatar } from "./validation";

export async function getProfile(userId: string) {
  const [row] = await db
    .select({
      name: user.name,
      username: user.username,
      image: user.image,
      displayName: userProfile.displayName,
      bio: userProfile.bio,
      avatar: userProfile.avatar,
      avatarOverride: userProfile.avatarOverride,
    })
    .from(user)
    .leftJoin(userProfile, eq(userProfile.userId, user.id))
    .where(eq(user.id, userId));
  if (!row) return null;
  return {
    displayName: row.displayName ?? row.name,
    username: row.username,
    bio: row.bio ?? "",
    avatar: row.avatarOverride ? row.avatar : discordAvatar(row.image),
  };
}

export function getProfilePins(userId: string) {
  return db
    .select({
      id: manga.id,
      title: manga.title,
      cover: manga.cover,
      slot: profilePin.slot,
    })
    .from(profilePin)
    .innerJoin(manga, eq(manga.id, profilePin.mangaId))
    .where(eq(profilePin.userId, userId))
    .orderBy(asc(profilePin.slot));
}
