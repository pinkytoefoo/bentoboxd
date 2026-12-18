"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type {
  CommentView,
  ThreadPage,
  ThreadView,
} from "@/lib/comments/validation";
import {
  deleteComment,
  getOwnComment,
  loadCommentPage,
  loadReplyPage,
  postComment,
  reportComment,
  revealComment,
  updateComment,
} from "../comment-actions";

export function Composer({
  reference,
  parentId = null,
  edit,
  onDone,
  onCancel,
  review = false,
}: {
  reference: string;
  parentId?: string | null;
  edit?: { id: string; body: string; isSpoiler: boolean };
  onDone?: () => void;
  onCancel?: () => void;
  review?: boolean;
}) {
  const router = useRouter();
  const [body, setBody] = useState(edit?.body ?? "");
  const [spoiler, setSpoiler] = useState(edit?.isSpoiler ?? false);
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const requestId = useRef<string | null>(null);
  const label = edit
    ? review
      ? "Edit review"
      : "Edit comment"
    : parentId
      ? "Write a reply"
      : review
        ? "Write a review"
        : "Write a comment";
  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        setError("");
        if (!requestId.current) requestId.current = crypto.randomUUID();
        start(async () => {
          try {
            const result = edit
              ? await updateComment({ id: edit.id, body, isSpoiler: spoiler })
              : await postComment({
                  id: requestId.current,
                  reference,
                  parentId,
                  body,
                  isSpoiler: spoiler,
                  kind: review ? "review" : "comment",
                });
            if (result.error) {
              setError(result.error);
              return;
            }
            setBody("");
            setSpoiler(false);
            requestId.current = null;
            onDone?.();
            router.refresh();
          } catch {
            setError(`Your ${review ? "review" : "comment"} couldn’t be saved. Please try again.`);
          }
        });
      }}
    >
      <fieldset disabled={pending} className="space-y-3 disabled:opacity-60">
        <legend className="sr-only">{label}</legend>
        <textarea
          aria-label={label}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          maxLength={3000}
          rows={3}
          required
          placeholder={
            review
              ? "Write a review…"
              : parentId
                ? "Write a reply…"
                : "Share your thoughts…"
          }
          className="w-full resize-y rounded-lg border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-primary/40"
        />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="flex items-center gap-2 text-xs text-muted-foreground">
            <input
              type="checkbox"
              checked={spoiler}
              onChange={(event) => setSpoiler(event.target.checked)}
            />
            Contains spoilers
          </label>
          <span className="text-xs text-muted-foreground">
            {body.length} / 3000
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={!body.trim()}
            className="rounded-lg bg-primary px-3 py-2 text-xs font-medium text-primary-foreground disabled:opacity-40"
          >
            {pending
              ? "Saving…"
              : edit
                ? "Save changes"
                : parentId
                  ? "Post reply"
                  : review
                    ? "Publish review"
                    : "Post comment"}
          </button>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="text-xs text-muted-foreground hover:underline"
            >
              Cancel
            </button>
          )}
        </div>
      </fieldset>
      <p role="status" className="text-xs text-destructive">
        {error}
      </p>
    </form>
  );
}

export function CommentItem({
  item,
  reference,
  signedIn,
  isRoot = false,
  children,
  review = false,
}: {
  item: CommentView;
  reference: string;
  signedIn: boolean;
  isRoot?: boolean;
  children?: React.ReactNode;
  review?: boolean;
}) {
  const router = useRouter();
  const [revealed, setRevealed] = useState<string | null>(null);
  const [editing, setEditing] = useState<{
    id: string;
    body: string;
    isSpoiler: boolean;
  } | null>(null);
  const [reply, setReply] = useState(false);
  const [report, setReport] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [reason, setReason] = useState("spam");
  const [details, setDetails] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const action = (work: () => Promise<void>) =>
    start(async () => {
      setError("");
      try {
        await work();
      } catch {
        setError("This action couldn’t be completed. Please try again.");
      }
    });
  return (
    <article
      id={`${review ? "review" : "comment"}-${item.id}`}
      className="scroll-mt-24 space-y-3"
    >
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
        <span className="font-medium">
          {item.username ? (
            <Link
              href={`/u/${encodeURIComponent(item.username)}`}
              className="hover:underline"
            >
              {item.author}
            </Link>
          ) : (
            item.author
          )}
        </span>
        <time dateTime={item.createdAt} className="text-muted-foreground">
          {new Date(item.createdAt).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
            timeZone: "UTC",
          })}
        </time>
        {item.updatedAt !== item.createdAt && !item.removed && (
          <span className="text-muted-foreground">edited</span>
        )}
        {item.spoiler && !item.removed && (
          <span className="rounded border px-1.5 py-0.5 text-[10px] text-muted-foreground">
            Spoiler
          </span>
        )}
      </div>
      {item.removed ? (
        <p className="text-sm text-muted-foreground italic">Comment removed.</p>
      ) : editing ? (
        <Composer
          reference={reference}
          edit={editing}
          review={review}
          onDone={() => setEditing(null)}
          onCancel={() => setEditing(null)}
        />
      ) : item.spoiler && revealed === null ? (
        <button
          type="button"
          disabled={pending}
          className="w-full rounded-lg border border-dashed bg-muted/20 px-4 py-4 text-left text-sm text-muted-foreground hover:bg-muted/40"
          onClick={() =>
            action(async () => {
              const result = await revealComment(item.id);
              if (result.error) setError(result.error);
              else setRevealed(result.body ?? "");
            })
          }
        >
          {pending
            ? "Loading…"
            : review
              ? "Spoiler hidden · Reveal review"
              : "Spoiler hidden · Reveal comment"}
        </button>
      ) : (
        <div className="space-y-2">
          <p className="text-sm leading-6 break-words whitespace-pre-wrap">
            {revealed ?? item.body}
          </p>
          {item.spoiler && (
            <button
              type="button"
              className="text-xs text-muted-foreground hover:underline"
              onClick={() => setRevealed(null)}
            >
              Hide spoiler
            </button>
          )}
        </div>
      )}
      {!item.removed && !editing && (
        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
          {isRoot && signedIn && (
            <button
              type="button"
              onClick={() => setReply(!reply)}
              className="hover:text-foreground"
            >
              Reply
            </button>
          )}
          {item.own && (
            <>
              <button
                type="button"
                disabled={pending}
                className="hover:text-foreground"
                onClick={() =>
                  action(async () => {
                    const result = await getOwnComment(item.id);
                    if ("error" in result) setError(result.error ?? "");
                    else setEditing({ id: item.id, ...result });
                  })
                }
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="hover:text-foreground"
              >
                Delete
              </button>
            </>
          )}
          {!item.own &&
            signedIn &&
            (item.reported ? (
              <span>Reported</span>
            ) : (
              <button
                type="button"
                onClick={() => setReport(!report)}
                className="hover:text-foreground"
              >
                Report
              </button>
            ))}
        </div>
      )}
      {confirmDelete && (
        <div className="flex flex-wrap items-center gap-3 rounded-lg border p-3 text-xs">
          <span>{review ? "Delete this review?" : "Delete this comment?"}</span>
          <button
            type="button"
            disabled={pending}
            className="text-destructive underline"
            onClick={() =>
              action(async () => {
                const result = await deleteComment(item.id);
                if (result.error) setError(result.error);
                else {
                  setConfirmDelete(false);
                  router.refresh();
                }
              })
            }
          >
            {pending
              ? "Deleting…"
              : review
                ? "Delete review"
                : "Delete comment"}
          </button>
          <button type="button" onClick={() => setConfirmDelete(false)}>
            Cancel
          </button>
        </div>
      )}
      {report && !item.reported && (
        <form
          className="space-y-3 rounded-lg border p-3"
          onSubmit={(event) => {
            event.preventDefault();
            action(async () => {
              const result = await reportComment({
                id: item.id,
                reason,
                details,
              });
              if (result.error) setError(result.error);
              else {
                setReport(false);
                router.refresh();
              }
            });
          }}
        >
          <label className="block space-y-1 text-xs">
            <span>Report reason</span>
            <select
              aria-label="Report reason"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              className="block w-full rounded border bg-background px-2 py-2"
            >
              <option value="spam">Spam</option>
              <option value="harassment">Harassment</option>
              <option value="spoilers">Unmarked spoilers</option>
              <option value="other">Other</option>
            </select>
          </label>
          <textarea
            aria-label="Report details (optional)"
            maxLength={500}
            rows={2}
            value={details}
            onChange={(event) => setDetails(event.target.value)}
            placeholder="Details (optional)"
            className="w-full rounded border bg-background px-2 py-2 text-sm"
          />
          <div className="flex gap-3 text-xs">
            <button
              type="submit"
              disabled={pending}
              className="rounded border px-3 py-2"
            >
              {pending ? "Sending…" : "Send report"}
            </button>
            <button type="button" onClick={() => setReport(false)}>
              Cancel
            </button>
          </div>
        </form>
      )}
      {reply && !item.removed && (
        <div className="border-l pl-4">
          <Composer
            reference={reference}
            parentId={item.id}
            onDone={() => setReply(false)}
            onCancel={() => setReply(false)}
          />
        </div>
      )}
      <p role="status" className="text-xs text-destructive">
        {error}
      </p>
      {children}
    </article>
  );
}

const key = (comment: CommentView) =>
  `${comment.id}:${comment.updatedAt}:${comment.spoiler}:${comment.removed}`;
function Thread({
  item,
  reference,
  signedIn,
}: {
  item: ThreadView;
  reference: string;
  signedIn: boolean;
}) {
  const [replies, setReplies] = useState(item.replies);
  const [initial, setInitial] = useState(item.replies);
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  if (initial !== item.replies) {
    setInitial(item.replies);
    setReplies(item.replies);
  }
  return (
    <CommentItem item={item} reference={reference} signedIn={signedIn} isRoot>
      {replies.items.length > 0 && (
        <div className="space-y-5 border-l pl-4 sm:pl-6">
          {replies.items.map((reply) => (
            <CommentItem
              key={key(reply)}
              item={reply}
              reference={reference}
              signedIn={signedIn}
            />
          ))}
          {replies.next && (
            <button
              type="button"
              disabled={pending}
              className="text-xs text-muted-foreground hover:underline"
              onClick={() =>
                start(async () => {
                  try {
                    const result = await loadReplyPage({
                      parentId: item.id,
                      cursor: replies.next,
                    });
                    if (result.error) setError(result.error);
                    else if (result.page)
                      setReplies({
                        items: [...replies.items, ...result.page.items],
                        next: result.page.next,
                      });
                  } catch {
                    setError("Replies couldn’t be loaded.");
                  }
                })
              }
            >
              {pending ? "Loading…" : "More replies"}
            </button>
          )}
          <p role="status" className="text-xs text-destructive">
            {error}
          </p>
        </div>
      )}
    </CommentItem>
  );
}

export function Comments({
  reference,
  mangaId,
  initial,
  signedIn,
}: {
  reference: string;
  mangaId: number | null;
  initial: ThreadPage;
  signedIn: boolean;
}) {
  const [page, setPage] = useState(initial);
  const [lastInitial, setLastInitial] = useState(initial);
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  if (lastInitial !== initial) {
    setLastInitial(initial);
    setPage(initial);
  }
  return (
    <section
      id="comments"
      className="mt-12 scroll-mt-24 space-y-6 border-t pt-8"
      aria-labelledby="comments-heading"
    >
      <div className="flex items-center justify-between">
        <h2 id="comments-heading" className="text-xl font-semibold">
          Comments
        </h2>
        <span className="text-xs text-muted-foreground">Newest first</span>
      </div>
      {signedIn ? (
        <Composer reference={reference} />
      ) : (
        <p className="rounded-lg border px-4 py-3 text-sm text-muted-foreground">
          <Link
            href="/auth/login"
            className="text-foreground underline underline-offset-4"
          >
            Sign in
          </Link>{" "}
          to join the discussion.
        </p>
      )}
      {page.items.length ? (
        <div className="divide-y">
          {page.items.map((item) => (
            <div key={key(item)} className="py-5 first:pt-0">
              <Thread item={item} reference={reference} signedIn={signedIn} />
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">No comments yet.</p>
      )}
      {page.next && mangaId !== null && (
        <button
          type="button"
          disabled={pending}
          className="rounded-lg border px-4 py-2 text-sm hover:bg-muted"
          onClick={() =>
            start(async () => {
              try {
                const result = await loadCommentPage({
                  mangaId,
                  cursor: page.next,
                });
                if (result.error) setError(result.error);
                else if (result.page)
                  setPage({
                    items: [...page.items, ...result.page.items],
                    next: result.page.next,
                  });
              } catch {
                setError("Comments couldn’t be loaded.");
              }
            })
          }
        >
          {pending ? "Loading…" : "More comments"}
        </button>
      )}
      <p role="status" className="text-xs text-destructive">
        {error}
      </p>
    </section>
  );
}
