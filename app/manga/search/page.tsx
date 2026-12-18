import Link from "next/link";
import { MangaGrid } from "@/components/manga-grid";
import { searchManga } from "@/lib/catalog";
import {
  CATALOG_GENRES,
  CATALOG_STATUSES,
  catalogGenre,
  catalogStatus,
} from "@/lib/catalog/filters";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const query =
    typeof params.q === "string" ? params.q.trim().slice(0, 200) : "";
  const page = Math.min(
    120,
    Math.max(
      1,
      Number.parseInt(
        typeof params.page === "string" ? params.page : "1",
        10
      ) || 1
    )
  );
  const sort = params.sort === "trending" ? "trending" : "popular";
  const genre = catalogGenre(params.genre);
  const status = catalogStatus(params.status);
  const results = await searchManga({
    query,
    sort,
    genre,
    status,
    page,
    perPage: 24,
  });
  const href = (nextPage: number) => {
    const filters = new URLSearchParams({
      q: query,
      sort,
      page: String(nextPage),
    });
    if (genre) filters.set("genre", genre);
    if (status) filters.set("status", status);
    return `/manga/search?${filters}`;
  };
  return (
    <main className="mx-auto max-w-6xl space-y-6 px-5 py-10">
      <h1 className="text-2xl font-semibold">
        {query
          ? `Results for “${query}”`
          : sort === "trending"
            ? "Trending manga"
            : "Popular manga"}
      </h1>
      {!query && sort === "trending" && (
        <p className="text-sm text-muted-foreground">
          Rising fastest over the past 30 days on MangaBaka.
        </p>
      )}
      <form
        key={[query, sort, genre, status].join(":")}
        action="/manga/search"
        className="flex flex-wrap items-end gap-3"
      >
        <label className="flex min-w-48 flex-1 flex-col gap-1.5 text-sm">
          Title
          <input
            name="q"
            defaultValue={query}
            maxLength={200}
            aria-label="Search manga"
            placeholder="Search manga"
            className="min-w-0 flex-1 rounded-lg border bg-background px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          Ranking
          <select
            name="sort"
            defaultValue={sort}
            className="rounded-lg border bg-background px-3 py-2"
          >
            <option value="popular">Popular</option>
            <option value="trending">Trending</option>
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          Genre
          <select
            name="genre"
            defaultValue={genre ?? ""}
            className="rounded-lg border bg-background px-3 py-2"
          >
            <option value="">All genres</option>
            {Object.entries(CATALOG_GENRES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm">
          Publication status
          <select
            name="status"
            defaultValue={status ?? ""}
            className="rounded-lg border bg-background px-3 py-2"
          >
            <option value="">All statuses</option>
            {Object.entries(CATALOG_STATUSES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button className="rounded-lg bg-primary px-4 py-2 text-primary-foreground">
          Apply
        </button>
        {(query || genre || status) && (
          <Link
            href={`/manga/search?sort=${sort}`}
            className="px-1 py-2 text-sm text-muted-foreground underline underline-offset-4"
          >
            Clear filters
          </Link>
        )}
      </form>
      {query && (
        <p className="text-sm text-muted-foreground">
          Title searches are ordered by relevance.
        </p>
      )}
      {results.items.length ? (
        <MangaGrid manga={results.items} />
      ) : (
        <p className="text-muted-foreground">
          No manga found. Try another title or change your filters.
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
