import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/auth";
import { getLibrary } from "@/lib/library/queries";
import {
  libraryParams,
  libraryHref,
  statusLabels,
  LIBRARY_PAGE_SIZE,
} from "@/lib/library/validation";
import { LibraryEntry } from "./library-entry";

export const metadata = {
  title: "Library · bentoboxd",
  robots: { index: false, follow: false },
};
export default async function Library({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; page?: string }>;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/auth/login?returnTo=/library");
  const { status, page } = libraryParams(await searchParams);
  const data = await getLibrary(session.user.id, status, page);
  if (data.page !== page) redirect(libraryHref(status, data.page));
  const first = (data.page - 1) * LIBRARY_PAGE_SIZE + 1;
  const last = Math.min(data.page * LIBRARY_PAGE_SIZE, data.count);
  return (
    <main className="wrap space-y-6 pt-6 pb-12">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">Library</h1>
        <Link href="/manga" className="action">
          Browse manga
        </Link>
      </header>
      {data.counts.all > 0 && (
        <nav
          aria-label="Reading status filter"
          className="flex flex-wrap gap-x-4 gap-y-1"
        >
          {(Object.keys(statusLabels) as (keyof typeof statusLabels)[]).map(
            (value) => (
              <Link
                key={value}
                href={libraryHref(value)}
                aria-current={value === status ? "page" : undefined}
                className={`py-2 text-sm ${value === status ? "font-bold text-primary underline underline-offset-8" : "text-muted-foreground hover:text-foreground"}`}
              >
                {statusLabels[value]}{" "}
                <span className="ml-1 font-normal tabular-nums">
                  {data.counts[value]}
                </span>
              </Link>
            )
          )}
        </nav>
      )}
      {data.count ? (
        <p className="text-sm text-muted-foreground">
          {data.pages > 1
            ? `${first}–${last} of ${data.count} saved manga`
            : `${data.count} saved manga`}
        </p>
      ) : (
        <div className="space-y-3 py-14 text-center">
          <h2 className="shelf-title">
            {data.counts.all
              ? "No manga with this status"
              : "Your library is empty"}
          </h2>
          {data.counts.all ? (
            <Link
              className="inline-block underline underline-offset-4"
              href="/library"
            >
              Show all saved manga
            </Link>
          ) : (
            <p className="text-muted-foreground">
              Open a manga and select save to add it here.
            </p>
          )}
        </div>
      )}
      {data.items.length ? (
        <div
          aria-label="Saved manga"
          className="grid gap-x-10 gap-y-2 xl:grid-cols-2"
        >
          {data.items.map((entry) => (
            <LibraryEntry key={entry.id} entry={entry} />
          ))}
        </div>
      ) : null}
      {data.pages > 1 && (
        <nav
          aria-label="Library pagination"
          className="flex flex-wrap items-center justify-between gap-4 text-sm"
        >
          <span className="text-muted-foreground">
            Page {data.page} of {data.pages}
          </span>
          <div className="flex items-center gap-4">
            {data.page > 1 && (
              <Link
                className="underline underline-offset-4"
                href={libraryHref(status, data.page - 1)}
              >
                Previous
              </Link>
            )}
            {data.page < data.pages && (
              <Link
                className="underline underline-offset-4"
                href={libraryHref(status, data.page + 1)}
              >
                Next
              </Link>
            )}
          </div>
        </nav>
      )}
    </main>
  );
}
