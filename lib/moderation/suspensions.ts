import { eq } from "drizzle-orm";
import { db } from "@/drizzle/db";
import { commentSuspension } from "@/drizzle/schemas/comment";

export const suspensionMessage =
  "This account is suspended. Contact support if you believe this is a mistake.";
export async function isSuspended(userId: string) {
  const [row] = await db
    .select({ id: commentSuspension.userId })
    .from(commentSuspension)
    .where(eq(commentSuspension.userId, userId));
  return !!row;
}
