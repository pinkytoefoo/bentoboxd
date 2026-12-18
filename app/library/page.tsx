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
  return (
    <main className="mx-auto max-w-4xl space-y-6 px-5 py-10 sm:px-8">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Library</h1>
        <Link
          href="/manga"
          className="text-sm text-muted-foreground underline underline-offset-4"
        >
          Browse manga
        </Link>
      </header>
      <nav aria-label="Reading status filter" className="flex flex-wrap gap-2">
        {(Object.keys(statusLabels) as (keyof typeof statusLabels)[]).map(
          (value) => (
            <Link
              key={value}
              href={libraryHref(value)}
              aria-current={value === status ? "page" : undefined}
              className={`rounded-lg border px-3 py-2 text-sm ${value === status ? "bg-muted font-medium" : "text-muted-foreground hover:text-foreground"}`}
            >
              {statusLabels[value]}{" "}
              <span className="ml-1 text-xs text-muted-foreground tabular-nums">
                {data.counts[value]}
              </span>
            </Link>
          )
        )}
      </nav>
      <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
        <p>
          {data.count
            ? `${(data.page - 1) * LIBRARY_PAGE_SIZE + 1}–${Math.min(data.page * LIBRARY_PAGE_SIZE, data.count)} of ${data.count} saved manga`
            : `${data.counts.all ? "No manga with this status." : "No saved manga yet."}`}
        </p>
        <p>Recently updated</p>
      </div>
      {data.items.length ? (
        <div aria-label="Saved manga" className="divide-y border-y">
          {data.items.map((entry) => (
            <LibraryEntry key={entry.id} entry={entry} />
          ))}
        </div>
      ) : (
        <div className="rounded-lg border p-8 text-sm text-muted-foreground">
          {data.counts.all ? (
            "Choose another status to see your saved manga."
          ) : (
            <>
              Save manga from a manga page to start your library.{" "}
              <Link href="/manga" className="text-foreground underline">
                Browse manga
              </Link>
            </>
          )}
        </div>
      )}
      {data.count > 0 && (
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
            {data.page > 1 && data.page < data.pages && (
              <span aria-hidden="true" className="text-muted-foreground">
                ·
              </span>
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
