import { z } from "zod";
export const commentCursor = z.object({
  createdAt: z.string().datetime(),
  id: z.string().uuid(),
});
export const commentInput = z.object({
  reference: z
    .string()
    .max(64)
    .regex(/^(?:mangabaka-)?[1-9]\d*$/),
  id: z.string().uuid(),
  parentId: z.string().uuid().nullable(),
  body: z
    .string()
    .trim()
    .min(1, "Write a comment first.")
    .max(3000, "Comments can have up to 3,000 characters."),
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
