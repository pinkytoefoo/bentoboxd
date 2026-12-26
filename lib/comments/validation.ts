import { z } from "zod";
import { CATALOG_REFERENCE_PATTERN } from "@/lib/catalog/reference";
export const commentCursor = z.object({
  createdAt: z.string().datetime(),
  id: z.string().uuid(),
});
export const commentInput = z.object({
  kind: z.enum(["comment", "review"]).default("comment"),
  reference: z
    .string()
    .max(64)
    .regex(CATALOG_REFERENCE_PATTERN),
  id: z.string().uuid(),
  parentId: z.string().uuid().nullable(),
  body: z
    .string()
    .trim()
    .min(1, "Write something first.")
    .max(3000, "Use up to 3,000 characters."),
  isSpoiler: z.boolean(),
});
export const editCommentInput = commentInput.pick({
  id: true,
  body: true,
  isSpoiler: true,
});
export const reportInput = z.object({
  id: z.string().uuid(),
  reason: z.enum(["spam", "harassment", "spoilers", "other"]),
  details: z.string().trim().max(500),
});
export type CommentView = {
  id: string;
  body: string | null;
  spoiler: boolean;
  own: boolean;
  reported: boolean;
  removed: boolean;
  parentId: string | null;
  author: string;
  username: string | null;
  createdAt: string;
  updatedAt: string;
};
export type CommentPage = {
  items: CommentView[];
  next: z.infer<typeof commentCursor> | null;
};
export type ThreadView = CommentView & { replies: CommentPage };
export type ThreadPage = { items: ThreadView[]; next: CommentPage["next"] };
