"use server";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth/auth";
import { isSuspended, suspensionMessage } from "@/lib/moderation/suspensions";
import { mutateLibrary } from "@/lib/library/mutations";
export async function updateLibrary(
  input: unknown
): Promise<{ ok: true; error?: never } | { error: string; ok?: never }> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return { error: "Sign in to manage your library." };
  try {
    if (await isSuspended(session.user.id)) return { error: suspensionMessage };
    const result = await mutateLibrary(session.user.id, input);
    if (result.error) return result;
    revalidatePath("/library");
    revalidatePath("/profile");
    revalidatePath("/manga/[id]", "page");
    if (session.user.username) revalidatePath(`/u/${session.user.username}`);
    return { ok: true };
  } catch {
    return { error: "Your library couldn’t be updated. Please try again." };
  }
}
