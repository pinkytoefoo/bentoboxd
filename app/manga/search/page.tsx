import { catalogAverages } from "@/lib/catalog/library";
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
    <main className="wrap space-y-8 pt-6 pb-12">
      <h1 className="page-title">
        {query ? (
          <>
            Results for “<span className="normal-case">{query}</span>”
          </>
        ) : sort === "trending" ? (
          "Trending manga"
        ) : (
          "Popular manga"
        )}
      </h1>
      <form
        key={[query, sort, genre, status].join(":")}
        action="/manga/search"
        className="grid grid-cols-2 items-end gap-3 font-medium lg:flex lg:flex-wrap"
      >
        <label className="col-span-2 flex min-w-0 flex-1 flex-col gap-1.5 text-sm">
          Search manga
          <input
            type="search"
            name="q"
            defaultValue={query}
            maxLength={200}
            placeholder="Enter a title"
            className="h-11 min-w-0 rounded-lg border bg-background px-3 py-2 normal-case placeholder:lowercase"
          />
        </label>
        <label className="flex min-w-0 flex-col gap-1.5 text-sm">
          Ranking
          <select
            name="sort"
            defaultValue={sort}
            className="h-11 min-w-0 rounded-lg border bg-background px-3 py-2"
          >
            <option value="popular">popular</option>
            <option value="trending">trending</option>
          </select>
        </label>
        <label className="flex min-w-0 flex-col gap-1.5 text-sm">
          Genre
          <select
            name="genre"
            defaultValue={genre ?? ""}
            className="h-11 min-w-0 rounded-lg border bg-background px-3 py-2"
          >
            <option value="">all genres</option>
            {Object.entries(CATALOG_GENRES).map(([value, label]) => (
              <option key={value} value={value}>
                {label.toLowerCase()}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-w-0 flex-col gap-1.5 text-sm">
          Publication status
          <select
            name="status"
            defaultValue={status ?? ""}
            className="h-11 min-w-0 rounded-lg border bg-background px-3 py-2"
          >
            <option value="">all statuses</option>
            {Object.entries(CATALOG_STATUSES).map(([value, label]) => (
              <option key={value} value={value}>
                {label.toLowerCase()}
              </option>
            ))}
          </select>
        </label>
        <button className="action h-11">Apply filters</button>
        {(query || genre || status) && (
          <Link
            href={`/manga/search?sort=${sort}`}
            className="px-1 py-2 text-sm text-muted-foreground underline underline-offset-4"
          >
            Clear filters
          </Link>
        )}
      </form>
      {results.items.length ? (
        <MangaGrid
          manga={results.items}
          averages={await catalogAverages(results.items)}
        />
      ) : (
        <div className="py-12 text-center">
          <h2 className="shelf-title">No matches</h2>
          <p className="mt-2 text-muted-foreground">
            Try a shorter title or a different genre.
          </p>
          <Link className="action mt-6" href="/manga/search">
            Browse all manga
          </Link>
        </div>
      )}
      {(page > 1 || (results.hasNextPage && page < 120)) && (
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
      )}
      <p className="text-sm text-muted-foreground">
        Catalog by{" "}
        <a href="https://mangabaka.org" className="underline">
          MangaBaka
        </a>
        .
      </p>
    </main>
  );
}
