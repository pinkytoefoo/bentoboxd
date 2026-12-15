import Link from "next/link";
import { MangaGrid } from "@/components/manga-grid";
import { searchManga } from "@/lib/catalog";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; sort?: string }>;
}) {
  const params = await searchParams;
  const query =
    typeof params.q === "string" ? params.q.trim().slice(0, 200) : "";
  const page = Math.min(
    120,
    Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1)
  );
  const sort = params.sort === "trending" ? "trending" : "popular";
  const results = await searchManga({ query, sort, page, perPage: 24 });
  const href = (nextPage: number) =>
    `/manga/search?${new URLSearchParams({ q: query, sort, page: String(nextPage) })}`;
  return (
    <main className="mx-auto max-w-6xl space-y-6 px-5 py-10">
      <h1 className="text-2xl font-semibold">
        {query
          ? `Results for “${query}”`
          : sort === "trending"
            ? "Trending manga"
            : "Popular manga"}
      </h1>
      <form action="/manga/search" className="flex gap-3">
        <input
          name="q"
          defaultValue={query}
          maxLength={200}
          aria-label="Search manga"
          placeholder="Search manga"
          className="min-w-0 flex-1 rounded-lg border bg-background px-3 py-2"
        />
        <button className="rounded-lg bg-primary px-4 py-2 text-primary-foreground">
          Search
        </button>
      </form>
      {results.items.length ? (
        <MangaGrid manga={results.items} />
      ) : (
        <p className="text-muted-foreground">
          No manga found. Try another title.
        </p>
      )}
      <nav
        aria-label="Search pagination"
        className="flex items-center justify-between text-sm"
      >
        {page > 1 ? (
          <Link href={href(page - 1)} className="underline">
            Previous
          </Link>
        ) : (
          <span />
        )}
        <span className="text-muted-foreground">Page {page}</span>
        {results.hasNextPage && page < 120 ? (
          <Link href={href(page + 1)} className="underline">
            Next
          </Link>
        ) : (
          <span />
        )}
      </nav>
      <p className="text-xs text-muted-foreground">
        Metadata and external scores from{" "}
        <a href="https://mangabaka.org" className="underline">
          MangaBaka
        </a>
        .
      </p>
    </main>
  );
}
