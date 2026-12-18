import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { getAdmin } from "@/lib/moderation/access";
import {
  getModerationHistory,
  getReportQueue,
  findModerationUsers,
  getFlagQueue,
} from "@/lib/moderation/queries";
import { isAdminId } from "@/lib/moderation/policy";
import { ModerationControl } from "./moderation-control";
import { FlagQueue } from "./flag-queue";

export const metadata = {
  title: "Moderation · bentoboxd",
  robots: { index: false, follow: false },
};
const cursorSchema = z.object({
  date: z.string().datetime(),
  id: z.string().uuid(),
});
const date = (value: string) =>
  new Date(value).toLocaleString("en-US", {
    timeZone: "UTC",
    dateStyle: "medium",
    timeStyle: "short",
  }) + " UTC";
const reasons: Record<string, string> = {
  spam: "Spam",
  harassment: "Harassment",
  spoilers: "Unmarked spoilers",
  other: "Other",
};

export default async function ModerationPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const admin = await getAdmin();
  if (!admin) notFound();
  const params = await searchParams;
  const status = z
    .enum(["open", "resolved", "dismissed"])
    .catch("open")
    .parse(params.status);
  const parsed = cursorSchema.safeParse({
    date: params.afterDate,
    id: params.afterId,
  });
  const flagStatus = z
    .enum(["open", "resolved", "dismissed", "superseded"])
    .catch("open")
    .parse(params.flagStatus);
  const flagCursor = cursorSchema.safeParse({
    date: params.flagAfterDate,
    id: params.flagAfterId,
  });
  const query =
    typeof params.q === "string" ? params.q.trim().slice(0, 80) : "";
  const usersAfter =
    typeof params.usersAfter === "string"
      ? params.usersAfter.slice(0, 200)
      : null;
  const [rows, users, history, flags] = await Promise.all([
    getReportQueue(status, parsed.success ? parsed.data : null),
    findModerationUsers(query, usersAfter),
    getModerationHistory(),
    getFlagQueue(flagStatus, flagCursor.success ? flagCursor.data : null),
  ]);
  const reports = rows.slice(0, 20);
  const last = reports.at(-1);
  const next = last
    ? new URLSearchParams({
        status,
        afterDate: new Date(last.created_at).toISOString(),
        afterId: last.id,
        q: query,
      })
    : null;
  return (
    <main className="mx-auto max-w-5xl space-y-10 px-6 py-10">
      <header className="space-y-2">
        <h1 className="text-2xl font-semibold">Moderation</h1>
        <p className="text-sm text-muted-foreground">
          Review reports and manage suspensions. Reasons and actions are
          recorded.
        </p>
      </header>
      <section className="space-y-4" aria-labelledby="reports-heading">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 id="reports-heading" className="text-lg font-medium">
            Reports
          </h2>
          <nav aria-label="Report status" className="flex gap-4 text-sm">
            {(["open", "resolved", "dismissed"] as const).map((value) => (
              <Link
                key={value}
                href={`?status=${value}`}
                aria-current={status === value ? "page" : undefined}
                className={
                  status === value
                    ? "font-medium underline underline-offset-4"
                    : "text-muted-foreground"
                }
              >
                {value[0].toUpperCase() + value.slice(1)}
              </Link>
            ))}
          </nav>
        </div>
        <p className="text-xs text-muted-foreground">
          Oldest first · 20 per page · Spoilers are visible to moderators.
        </p>
        {reports.length === 0 ? (
          <p className="rounded-lg border p-5 text-sm text-muted-foreground">
            No {status} reports.
          </p>
        ) : (
          <div className="divide-y rounded-lg border px-5">
            {reports.map((report) => (
              <article
                key={report.id}
                id={`report-${report.id}`}
                className="space-y-4 py-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                  <Link
                    href={`/manga/${report.manga_id}#${report.kind === "review" ? "reviews" : "comments"}`}
                    className="font-medium hover:underline"
                  >
                    {report.title} ·{" "}
                    {report.kind === "review" ? "Review" : "Comment"}
                  </Link>
                  <time
                    className="text-xs text-muted-foreground"
                    dateTime={new Date(report.created_at).toISOString()}
                  >
                    {date(report.created_at)}
                  </time>
                </div>
                <p className="text-xs text-muted-foreground">
                  {reasons[report.reason]} · Reported by{" "}
                  {report.reporter ?? "Deleted account"} · Author:{" "}
                  {report.username ? (
                    <Link
                      href={`/u/${encodeURIComponent(report.username)}`}
                      className="underline"
                    >
                      {report.username}
                    </Link>
                  ) : (
                    (report.name ?? "Deleted account")
                  )}
                  {report.suspended ? " · Suspended" : ""}
                </p>
                {report.details && (
                  <p className="text-sm break-words whitespace-pre-wrap">
                    {report.details}
                  </p>
                )}
                <div className="space-y-1">
                  <h3 className="text-xs font-medium text-muted-foreground">
                    Reported text
                  </h3>
                  <p className="rounded-md bg-muted/30 p-3 text-sm break-words whitespace-pre-wrap">
                    {report.reported_body}
                  </p>
                </div>
                <div className="space-y-1">
                  <h3 className="text-xs font-medium text-muted-foreground">
                    Current {report.kind === "review" ? "review" : "comment"}
                  </h3>
                  <p className="text-sm break-words whitespace-pre-wrap">
                    {report.hidden_at
                      ? "Removed by moderation."
                      : report.deleted_at
                        ? "Deleted by author."
                        : report.body}
                  </p>
                </div>
                <div className="flex flex-wrap items-start gap-3">
                  {!report.hidden_at && (
                    <ModerationControl
                      action="hide"
                      id={report.comment_id}
                      label={
                        report.kind === "review"
                          ? "Remove review"
                          : "Remove comment"
                      }
                    />
                  )}
                  {status === "open" && (
                    <ModerationControl
                      action="dismiss"
                      id={report.id}
                      label="Dismiss report"
                    />
                  )}
                  {report.author_id && !isAdminId(report.author_id) && (
                    <ModerationControl
                      action={report.suspended ? "unsuspend" : "suspend"}
                      id={report.author_id}
                      label={report.suspended ? "Restore user" : "Suspend user"}
                    />
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
        <div className="flex gap-4 text-sm">
          {parsed.success && (
            <Link href={`?status=${status}`} className="underline">
              First page
            </Link>
          )}
          {rows.length > 20 && next && (
            <Link href={`?${next}`} className="underline">
              Next reports
            </Link>
          )}
        </div>
      </section>
      <FlagQueue rows={flags} status={flagStatus} after={flagCursor.success} />
      <section
        className="space-y-4 border-t pt-8"
        aria-labelledby="users-heading"
      >
        <h2 id="users-heading" className="text-lg font-medium">
          Users
        </h2>
        <form className="flex flex-wrap gap-2" action="/admin/moderation">
          <input type="hidden" name="status" value={status} />
          <input
            aria-label="Search username"
            name="q"
            defaultValue={query}
            maxLength={80}
            placeholder="Search username"
            className="min-w-0 flex-1 rounded-md border bg-background px-3 py-2 text-sm"
          />
          <button className="rounded-md border px-3 py-2 text-sm">
            Search
          </button>
          {query && (
            <Link
              href={`?status=${status}`}
              className="px-2 py-2 text-sm underline"
            >
              Clear
            </Link>
          )}
        </form>
        <p className="text-xs text-muted-foreground">
          {query
            ? "Up to 25 matching usernames. Refine the search if needed."
            : "Suspended accounts · 25 per page"}
        </p>
        {!users.length && (
          <p className="text-sm text-muted-foreground">
            {query ? "No matching users." : "No suspended users."}
          </p>
        )}
        <div className="divide-y">
          {users.slice(0, 25).map((user) => (
            <article
              key={user.id}
              className="flex flex-wrap items-start justify-between gap-4 py-3"
            >
              <div className="min-w-0 space-y-1">
                <p className="text-sm font-medium">
                  {user.username ?? user.name}
                  {isAdminId(user.id) ? " · Admin" : ""}
                </p>
                <p className="text-xs break-all text-muted-foreground">
                  {user.id}
                </p>
                {user.created_at && (
                  <p className="text-xs text-muted-foreground">
                    Suspended {date(user.created_at)}
                  </p>
                )}
              </div>
              {!isAdminId(user.id) && (
                <ModerationControl
                  action={user.created_at ? "unsuspend" : "suspend"}
                  id={user.id}
                  label={user.created_at ? "Restore user" : "Suspend user"}
                />
              )}
            </article>
          ))}
        </div>
        {!query && users.length > 25 && (
          <Link
            className="text-sm underline"
            href={`?${new URLSearchParams({ status, usersAfter: users[24].id })}`}
          >
            More suspended users
          </Link>
        )}
        {usersAfter && (
          <Link className="ml-4 text-sm underline" href={`?status=${status}`}>
            First users page
          </Link>
        )}
      </section>
      <section
        className="space-y-4 border-t pt-8"
        aria-labelledby="history-heading"
      >
        <h2 id="history-heading" className="text-lg font-medium">
          Recent actions
        </h2>
        <p className="text-xs text-muted-foreground">Latest 20 actions</p>
        {!history.length && (
          <p className="text-sm text-muted-foreground">No actions recorded.</p>
        )}
        <ol className="divide-y">
          {history.map((entry) => (
            <li key={entry.id} className="space-y-1 py-3 text-xs">
              <p>
                {entry.actor} · {entry.action} · {date(entry.created_at)}
              </p>
              <p className="break-all text-muted-foreground">
                {entry.target_id}
              </p>
              <p className="text-sm break-words whitespace-pre-wrap">
                {entry.reason}
              </p>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
