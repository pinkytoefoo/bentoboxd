import { commentCursor } from "@/lib/comments/validation";
import type { CommentPage } from "@/lib/comments/validation";

export type ReviewParams = Record<string, string | string[] | undefined>;
export function reviewCursor(params: ReviewParams): CommentPage["next"] {
  const parsed = commentCursor.safeParse({
    createdAt: params.reviewAfter,
    id: params.reviewId,
  });
  return parsed.success ? parsed.data : null;
}

export function reviewPageHref(
  pathname: string,
  search: string,
  cursor: CommentPage["next"]
) {
  const params = new URLSearchParams(search);
  params.delete("reviewAfter");
  params.delete("reviewId");
  if (cursor) {
    params.set("reviewAfter", cursor.createdAt);
    params.set("reviewId", cursor.id);
  }
  return `${pathname}${params.size ? `?${params}` : ""}#reviews`;
}
