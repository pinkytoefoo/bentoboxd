import Link from "next/link";
import { Search, Star, ArrowRight } from "lucide-react";

import { MangaGrid } from "@/components/manga-grid";
import { Manga } from "@/types/manga";

const TRENDING_MANGA: any[] = [
  {
    id: "berserk",
    title: "Berserk",
    cover:
      "https://cdn.myanimelist.net/images/manga/1/157931.jpg",
    type: "manga",
    status: "RELEASING",
    score: 9.4,
    chaptersCount: 376,
    genres: ["Action", "Fantasy"],
  },

  {
    id: "vagabond",
    title: "Vagabond",
    cover:
      "https://cdn.myanimelist.net/images/manga/1/259070.jpg",
    type: "manga",
    status: "HIATUS",
    score: 9.2,
    chaptersCount: 327,
    genres: ["Action", "Historical"],
  },

  {
    id: "solo-leveling",
    title: "Solo Leveling",
    cover:
      "https://cdn.myanimelist.net/images/manga/2/213145.jpg",
    type: "manhwa",
    status: "FINISHED",
    score: 8.8,
    chaptersCount: 179,
    genres: ["Action", "Fantasy"],
  },
];

const REVIEWS = [
  {
    username: "mangareader",
    manga: "Berserk",
    rating: 5,
    text: "One of the most memorable manga I've ever read.",
  },
  {
    username: "griffithfan",
    manga: "Vagabond",
    rating: 4.5,
    text: "The artwork alone makes this worth reading.",
  },
];

export default function Home() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      {/* Hero */}
      <section className="border-b border-border">
        <div className="mx-auto max-w-7xl px-6 py-20 md:px-12 md:py-28">
          <div className="max-w-3xl">
            <p className="mb-4 text-sm font-medium text-primary">
              THE SOCIAL MANGA DATABASE
            </p>

            <h1 className="text-5xl font-black tracking-tight md:text-7xl">
              Read.
              <br />
              Track.
              <br />
              <span className="text-muted-foreground">
                Talk about manga.
              </span>
            </h1>

            <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
              Discover manga, keep track of what you're reading,
              rate your favorites, and share your thoughts with
              other readers.
            </p>

            <div className="mt-8 flex max-w-xl items-center gap-2 rounded-lg border border-border bg-card p-2">
              <Search className="ml-2 h-5 w-5 text-muted-foreground" />

              <input
                placeholder="Search manga..."
                className="flex-1 bg-transparent px-2 py-2 text-sm outline-none"
              />

              <button className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground">
                Search
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Trending */}
      <section className="mx-auto max-w-7xl px-6 py-12 md:px-12">
        <div className="mb-6 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-bold">
              Trending this week
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              What the community is reading right now.
            </p>
          </div>

          <Link
            href="/manga"
            className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
          >
            View all
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <MangaGrid manga={TRENDING_MANGA} />
      </section>

      {/* Community */}
      <section className="border-y border-border bg-muted/20">
        <div className="mx-auto max-w-7xl px-6 py-12 md:px-12">
          <div className="mb-8">
            <h2 className="text-2xl font-bold">
              From the community
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              See what other readers are saying.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            {REVIEWS.map((review) => (
              <article
                key={`${review.username}-${review.manga}`}
                className="rounded-xl border border-border bg-card p-5"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-semibold">
                      @{review.username}
                    </p>

                    <p className="text-sm text-muted-foreground">
                      reviewed {review.manga}
                    </p>
                  </div>

                  <div className="flex items-center gap-1 text-sm">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    {review.rating}
                  </div>
                </div>

                <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                  "{review.text}"
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-6 py-20 text-center md:px-12">
        <h2 className="text-3xl font-bold">
          Keep track of everything you read.
        </h2>

        <p className="mx-auto mt-3 max-w-lg text-muted-foreground">
          Build your library, rate manga, write reviews, and
          see what your friends are reading.
        </p>

        <button className="mt-6 rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground">
          Create your account
        </button>
      </section>
    </main>
  );
}
