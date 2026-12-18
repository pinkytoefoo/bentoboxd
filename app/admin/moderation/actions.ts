"use server";

import { revalidatePath } from "next/cache";
import { getAdmin } from "@/lib/moderation/access";
import { moderationInput } from "@/lib/moderation/policy";
import { applyModeration } from "@/lib/moderation/mutations";

export async function moderate(input: unknown) {
  const admin = await getAdmin();
  if (!admin) return { error: "Admin access required." };
  const parsed = moderationInput.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  try {
    const result = await applyModeration(admin.id, parsed.data);
    revalidatePath("/admin/moderation");
    revalidatePath("/manga/[id]", "page");
    revalidatePath("/profile");
    revalidatePath("/u/[username]", "page");
    return {
      message: result.changed
        ? "Saved."
        : "Already handled. Refresh to see the current state.",
    };
  } catch (error) {
    // Known domain errors only; do not expose database messages to the browser.
    const message = error instanceof Error ? error.message : "";
    return {
      error: [
        "User no longer exists.",
        "Admin accounts cannot be suspended here.",
        "Admin access required.",
      ].includes(message)
        ? message
        : "The action couldn’t be saved. Please try again.",
    };
  }
}
