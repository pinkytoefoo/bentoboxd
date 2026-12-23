import { MangaGrid } from "@/components/manga-grid";
import { catalogAverages } from "@/lib/catalog/library";
import { Spotlight } from "./spotlight";
import Link from "next/link";
import { searchManga } from "@/lib/catalog";
import { readingRoomDisplay } from "@/app/reading-room-font";
import readingRoom from "@/app/reading-room.module.css";
import styles from "./discovery.module.css";

export default async function HomePage() {
  // Share the browse page's fetch/cache entries so shelves use the same rankings.
  const [popularPage, trendingPage] = await Promise.all([
    searchManga({ sort: "popular", page: 1, perPage: 24 }),
    searchManga({ sort: "trending", page: 1, perPage: 24 }),
  ]);

  const features = popularPage.items.slice(0, 5);
  const featuredIds = new Set(features.map(({ id }) => id));
  const trending = trendingPage.items
    .filter(({ id }) => !featuredIds.has(id))
    .slice(0, 6);
  const displayedIds = new Set([
    ...featuredIds,
    ...trending.map(({ id }) => id),
  ]);
  const popular = popularPage.items
    .filter(({ id }) => !displayedIds.has(id))
    .slice(0, 6);
  const averages = await catalogAverages([
    ...features,
    ...trending,
    ...popular,
  ]);
  return (
    <main
      className={`${readingRoomDisplay.variable} ${readingRoom.readingRoom} ${styles.page}`}
    >
      <div className={styles.content}>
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
            <div className="flex items-center justify-between gap-3">
              <h2 id={sort} className={readingRoom.sectionTitle}>
                {title}
              </h2>
              <Link
                href={`/manga/search?sort=${sort}`}
                aria-label={`View all ${sort} manga`}
                className="inline-flex min-h-(--reader-control-height) shrink-0 items-center text-sm font-semibold text-muted-foreground underline underline-offset-4 hover:text-foreground"
              >
                View all
              </Link>
            </div>
            {page.length > 0 ? (
              <MangaGrid
                className={styles.shelf}
                manga={page}
                averages={averages}
              />
            ) : (
              <p className="text-sm text-muted-foreground">
                No additional titles to show.
              </p>
            )}
          </section>
        ))}
        <p className="text-sm text-muted-foreground">
          Catalog by{" "}
          <a href="https://mangabaka.org" className="underline">
            MangaBaka
          </a>
        </p>
      </div>
    </main>
  );
}
