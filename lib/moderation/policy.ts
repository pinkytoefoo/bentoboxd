import { z } from "zod";

// Stable account IDs only. Never infer admin access from email or username.
export function isAdminId(
  id: string,
  configured = process.env.ADMIN_USER_IDS ?? ""
) {
  return configured
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean)
    .includes(id);
}

export const moderationInput = z
  .object({
    action: z.enum(["hide", "dismiss", "dismiss_flag", "suspend", "unsuspend"]),
    id: z.string().trim().min(1).max(200),
    reason: z.string().trim().min(1, "Add a short reason.").max(500),
  })
  .superRefine((value, ctx) => {
    if (
      ["hide", "dismiss", "dismiss_flag"].includes(value.action) &&
      !z.string().uuid().safeParse(value.id).success
    )
      ctx.addIssue({
        code: "custom",
        path: ["id"],
        message: "Invalid report or comment ID.",
      });
  });

export type ModerationInput = z.infer<typeof moderationInput>;
