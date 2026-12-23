import { MangaGrid } from "@/components/manga-grid";
import { catalogAverages } from "@/lib/catalog/library";
import { Spotlight } from "./spotlight";
import Link from "next/link";
import { searchManga } from "@/lib/catalog";
export default async function HomePage() {
  // Share the browse page's fetch/cache entries so shelves use the same rankings.
  const [popularPage, trendingPage] = await Promise.all([
    searchManga({ sort: "popular", page: 1, perPage: 24 }),
    searchManga({ sort: "trending", page: 1, perPage: 24 }),
  ]);

  const features = popularPage.items.slice(0, 5);
  const popular = popularPage.items.slice(1, 7);
  const trending = trendingPage.items.slice(0, 6);
  const averages = await catalogAverages([
    ...popularPage.items.slice(0, 7),
    ...trending,
  ]);
  return (
    <main className="wrap space-y-(--section-gap) pt-2 pb-14">
      <h1 className="sr-only">Discover manga</h1>
      {features.length > 0 && (
        <Spotlight
          items={features.map(
            ({ id, title, year, cover, description, genres, score }) => ({
              id,
              title,
              year,
              cover,
              description: description?.split(/^---+$/m)[0].slice(0, 500),
              genres,
              score,
              average: averages.get(id),
            })
          )}
        />
      )}

      {(
        [
          ["trending", "Trending this month", trending],
          ["popular", "Most popular", popular],
        ] as const
      ).map(([sort, title, page]) => (
        <section key={sort} aria-labelledby={sort} className="space-y-4">
          <div className="flex items-baseline justify-between gap-3">
            <h2 id={sort} className="shelf-title">
              {title}
            </h2>
            <Link
              href={`/manga/search?sort=${sort}`}
              aria-label={`View all ${sort} manga`}
              className="py-2 text-sm font-semibold text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
            >
              View all
            </Link>
          </div>
          <MangaGrid
            className="sm:max-[900px]:grid-cols-3"
            manga={page}
            averages={averages}
          />
        </section>
      ))}
      <p className="text-sm text-muted-foreground">
        Catalog by{" "}
        <a href="https://mangabaka.org" className="underline">
          MangaBaka
        </a>
      </p>
    </main>
  );
}
