import Image from "next/image";
import Link from "next/link";
import { searchManga } from "@/lib/catalog";
import { MangaCard } from "@/components/manga-card";

export default async function HomePage() {
  // Share the browse page's fetch/cache entries so shelves use the same rankings.
  const [popularPage, trendingPage] = await Promise.all([
    searchManga({ sort: "popular", page: 1, perPage: 24 }),
    searchManga({ sort: "trending", page: 1, perPage: 24 }),
  ]);
  const popularManga = popularPage.items.slice(0, 7);
  const trendingManga = trendingPage.items.slice(0, 6);

  const heroManga = popularManga[0];

  return (
    <main className="min-h-screen bg-background text-foreground">
      {/* Featured manga hero */}
      {heroManga && (
        <section className="relative isolate flex min-h-[440px] items-end overflow-hidden border-b border-border/50 sm:min-h-[500px] md:min-h-[560px]">
          {/* Background artwork */}
          <div className="absolute inset-0 -z-20">
            <Image
              src={heroManga.cover}
              alt=""
              fill
              priority
              sizes="100vw"
              className="scale-110 object-cover object-center opacity-30 blur-2xl"
            />
          </div>

          {/* Contrast overlays */}
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-background via-background/80 to-background/20" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-background/70 via-background/20 to-transparent" />

          <div className="mx-auto grid w-full max-w-7xl items-end gap-8 px-4 pt-24 pb-10 sm:px-6 sm:pb-12 md:grid-cols-[220px_minmax(0,1fr)] md:gap-10 md:px-8 md:pb-16 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-12">
            {/* Featured cover */}
            <div className="relative mx-auto hidden aspect-[2/3] w-full max-w-[220px] overflow-hidden rounded-xl border border-white/10 shadow-2xl shadow-black/40 md:block lg:max-w-[260px]">
              <Image
                src={heroManga.cover}
                alt={heroManga.title}
                fill
                sizes="(max-width: 1024px) 220px, 260px"
                className="object-cover"
              />
            </div>

            {/* Featured details */}
            <div className="max-w-3xl space-y-5">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-semibold tracking-[0.15em] text-primary uppercase">
                  <span className="size-1.5 rounded-full bg-primary" />
                  Popular manga
                </span>
              </div>

              <div className="space-y-3">
                <p className="text-sm font-medium tracking-[0.2em] text-muted-foreground uppercase">
                  Featured Manga
                </p>
                <h1 className="text-3xl leading-tight font-black tracking-tight sm:text-4xl md:text-5xl lg:text-6xl">
                  {heroManga.title}
                </h1>
              </div>

              <p className="max-w-xl text-sm leading-7 text-muted-foreground sm:text-base">
                Discover your next favorite manga. Track your reading progress,
                explore reviews, and build your collection alongside fellow
                fans.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href={`/manga/${heroManga.id}`}
                  className="inline-flex min-h-11 items-center justify-center rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground shadow-lg shadow-primary/20 transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary/90 hover:shadow-primary/30 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none"
                >
                  Explore Manga
                  <span className="ml-2" aria-hidden="true">
                    →
                  </span>
                </Link>

                <Link
                  href="/manga/search?sort=trending"
                  className="inline-flex min-h-11 items-center justify-center rounded-lg border border-border/70 bg-background/40 px-5 py-2.5 text-sm font-medium backdrop-blur-sm transition-colors hover:bg-muted/70 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
                >
                  Explore Trending
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Manga collections */}
      <div className="mx-auto max-w-7xl space-y-12 px-4 py-10 sm:px-6 sm:py-12 md:space-y-16 md:px-8 md:py-14">
        {/* Trending */}
        <section aria-labelledby="trending-heading" className="space-y-5">
          <div className="flex items-end justify-between gap-4 border-b border-border/60 pb-4">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold tracking-[0.2em] text-primary uppercase">
                Rising this month
              </p>
              <h2
                id="trending-heading"
                className="text-xl font-bold tracking-tight sm:text-2xl"
              >
                Trending Right Now
              </h2>
            </div>

            <Link
              href="/manga/search?sort=trending"
              className="shrink-0 rounded-md text-sm font-medium text-primary transition-colors hover:text-primary/80 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
            >
              View all <span aria-hidden="true">→</span>
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 md:grid-cols-4 lg:grid-cols-6">
            {trendingManga.map((manga) => (
              <MangaCard key={manga.id} manga={manga} />
            ))}
          </div>
        </section>

        {/* Popular */}
        <section aria-labelledby="popular-heading" className="space-y-5">
          <div className="flex items-end justify-between gap-4 border-b border-border/60 pb-4">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold tracking-[0.2em] text-primary uppercase">
                Catalog popularity
              </p>
              <h2
                id="popular-heading"
                className="text-xl font-bold tracking-tight sm:text-2xl"
              >
                Most Popular
              </h2>
            </div>

            <Link
              href="/manga/search?sort=popular"
              className="shrink-0 rounded-md text-sm font-medium text-primary transition-colors hover:text-primary/80 focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
            >
              View all <span aria-hidden="true">→</span>
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 md:grid-cols-4 lg:grid-cols-6">
            {popularManga.slice(1).map((manga) => (
              <MangaCard key={manga.id} manga={manga} />
            ))}
          </div>
        </section>
        <p className="text-xs text-muted-foreground">
          Catalog popularity and external scores provided by{" "}
          <a
            href="https://mangabaka.org"
            className="underline underline-offset-4"
          >
            MangaBaka
          </a>
          .
        </p>
      </div>
    </main>
  );
}
