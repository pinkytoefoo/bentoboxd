import Link from "next/link";
import { getFlagQueue } from "@/lib/moderation/queries";
import { isAdminId } from "@/lib/moderation/policy";
import { ModerationControl } from "./moderation-control";

const labels: Record<string, string> = {
  profanity: "Profanity match",
  duplicate: "Repeated text · same account, last 10 minutes",
  excessive_links: "4 or more links",
};
export function FlagQueue({
  rows,
  status,
  after,
}: {
  rows: Awaited<ReturnType<typeof getFlagQueue>>;
  status: "open" | "resolved" | "dismissed" | "superseded";
  after: boolean;
}) {
  const items = rows.slice(0, 20);
  const last = items.at(-1);
  return (
    <section
      className="space-y-4 border-t pt-8"
      aria-labelledby="flags-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 id="flags-heading" className="text-lg font-medium">
          Flagged comments and reviews
        </h2>
        <nav aria-label="Flag status" className="flex flex-wrap gap-4 text-sm">
          {(["open", "resolved", "dismissed", "superseded"] as const).map(
            (value) => (
              <Link
                key={value}
                href={`?flagStatus=${value}#flags-heading`}
                aria-current={status === value ? "page" : undefined}
                className={
                  status === value
                    ? "font-medium underline underline-offset-4"
                    : "text-muted-foreground"
                }
              >
                {value === "superseded"
                  ? "Changed"
                  : value[0].toUpperCase() + value.slice(1)}
              </Link>
            )
          )}
        </nav>
      </div>
      <p className="text-xs text-muted-foreground">
        Automatic checks only flag potential problems. Comments and reviews stay
        published until removed. Oldest first · 20 per page · Spoilers visible.
      </p>
      {status === "superseded" && (
        <p className="text-xs text-muted-foreground">
          These flags refer to earlier text. The author has since edited the
          comment.
        </p>
      )}
      {!items.length ? (
        <p className="rounded-lg border p-5 text-sm text-muted-foreground">
          No {status === "superseded" ? "changed" : status} flags.
        </p>
      ) : (
        <div className="divide-y rounded-lg border px-5">
          {items.map((flag) => (
            <article
              key={flag.id}
              id={`flag-${flag.id}`}
              className="space-y-4 py-5"
            >
              <div className="flex flex-wrap justify-between gap-2 text-sm">
                <Link
                  href={`/manga/${flag.manga_id}#${flag.kind === "review" ? "reviews" : "comments"}`}
                  className="font-medium hover:underline"
                >
                  {flag.title} · {flag.kind === "review" ? "Review" : "Comment"}
                </Link>
                <time
                  className="text-xs text-muted-foreground"
                  dateTime={new Date(flag.created_at).toISOString()}
                >
                  {new Date(flag.created_at).toLocaleString("en-US", {
                    timeZone: "UTC",
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}{" "}
                  UTC
                </time>
              </div>
              <p className="text-xs text-muted-foreground">
                Author:{" "}
                {flag.username ? (
                  <Link
                    className="underline"
                    href={`/u/${encodeURIComponent(flag.username)}`}
                  >
                    {flag.username}
                  </Link>
                ) : (
                  "Deleted account"
                )}
                {flag.suspended ? " · Suspended" : ""}
              </p>
              <ul className="flex flex-wrap gap-2">
                {flag.reasons.map((reason) => (
                  <li
                    key={reason}
                    className="rounded border px-2 py-1 text-xs text-muted-foreground"
                  >
                    {labels[reason] ?? reason}
                  </li>
                ))}
              </ul>
              <div className="space-y-1">
                <h3 className="text-xs font-medium text-muted-foreground">
                  Flagged text
                </h3>
                <p className="rounded-md bg-muted/30 p-3 text-sm break-words whitespace-pre-wrap">
                  {flag.flagged_body}
                </p>
              </div>
              <div className="space-y-1">
                <h3 className="text-xs font-medium text-muted-foreground">
                  Current {flag.kind === "review" ? "review" : "comment"}
                </h3>
                <p className="text-sm break-words whitespace-pre-wrap">
                  {flag.hidden_at
                    ? "Removed by moderation."
                    : flag.deleted_at
                      ? "Deleted by author."
                      : flag.body}
                </p>
              </div>
              <div className="flex flex-wrap items-start gap-3">
                {!flag.hidden_at && (
                  <ModerationControl
                    action="hide"
                    id={flag.comment_id}
                    label={
                      flag.kind === "review"
                        ? "Remove review"
                        : "Remove comment"
                    }
                  />
                )}
                {status === "open" && (
                  <ModerationControl
                    action="dismiss_flag"
                    id={flag.id}
                    label="Dismiss flag"
                  />
                )}
                {flag.author_id && !isAdminId(flag.author_id) && (
                  <ModerationControl
                    action={flag.suspended ? "unsuspend" : "suspend"}
                    id={flag.author_id}
                    label={flag.suspended ? "Restore user" : "Suspend user"}
                  />
                )}
              </div>
            </article>
          ))}
        </div>
      )}
      <div className="flex gap-4 text-sm">
        {after && (
          <Link
            className="underline"
            href={`?flagStatus=${status}#flags-heading`}
          >
            First flags page
          </Link>
        )}
        {rows.length > 20 && last && (
          <Link
            className="underline"
            href={`?${new URLSearchParams({ flagStatus: status, flagAfterDate: new Date(last.created_at).toISOString(), flagAfterId: last.id })}#flags-heading`}
          >
            Next flags
          </Link>
        )}
      </div>
    </section>
  );
}
