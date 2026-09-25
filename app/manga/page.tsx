// app/page.tsx
import Image from "next/image"
import Link from "next/link"
import { getPopularManga, getTrendingManga } from "@/lib/anilist/manga"
import { Star } from "lucide-react"
import { MangaCard } from "@/components/manga-card"

export default async function HomePage() {
  const [popularManga, trendingManga] = await Promise.all([
    getPopularManga(1, 7),
    getTrendingManga(1, 6),
  ]);

  const heroManga = popularManga[0];

  return (
    <main className="min-h-screen bg-background text-foreground pb-12">
      {/* main manga hero */}
      {heroManga && (
        <div className="relative w-full h-[50vh] md:h-[60vh] overflow-hidden flex items-end border-b border-border/40">
          <div className="absolute inset-0 z-0">
            <Image
              src={heroManga.cover}
              alt={heroManga.title}
              fill
              priority
              className="object-cover object-center blur-2xl opacity-20 scale-110"
            />
            <div className="absolute inset-0 bg-linear-to-t from-background via-background/60 to-transparent" />
          </div>

          <div className="container mx-auto px-4 z-10 pb-8 grid md:grid-cols-[200px_1fr] gap-6 items-end">
            <div className="hidden md:block relative aspect-[2/3] w-[200px] rounded-md overflow-hidden shadow-2xl border border-border/40">
              <Image src={heroManga.cover} alt={heroManga.title} fill className="object-cover" />
            </div>
            <div className="space-y-6">
              <span className="space-y-10 text-xs font-bold uppercase tracking-wider text-primary bg-primary/50 px-2.5 py-1 rounded-full">
                Community Favorite
              </span>
              <h1 className="text-4xl md:text-5xl font-black tracking-tight max-w-3xl">
                {heroManga.title}
              </h1>
              <p className="text-muted-foreground text-sm max-w-xl">
                Track your reading progress, review recent chapters, and customize your collection profile with thousands of fellow fans.
              </p>
              <div className="pt-2">
                <Link
                  href={`/manga/${heroManga.id}`}
                  className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow hover:bg-primary/90 transition-colors"
                >
                  View Details & Reviews
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* manga "scrolling" grid containers */}
      <div className="container mx-auto px-4 mt-12 space-y-12">
        {/* Trending Grid */}
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-border/40 pb-2">
            <h2 className="text-xl font-bold tracking-tight uppercase text-muted-foreground/80">
              Trending Right Now
            </h2>
            <Link href="/trending" className="text-s text-sidebar-primary hover:underline">
              Browse all →
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {trendingManga.map((manga) => (
              <MangaCard key={manga.id} manga={manga} />
              // <Link
              //   key={manga.id}
              //   href={`/manga/${manga.id}`}
              //   className="group relative block space-y-2 rounded-lg p-2 border border-transparent hover:border-border/60 hover:bg-muted/30 transition-all duration-200"
              // >
              //   <div className="relative aspect-[2/3] w-full rounded-md overflow-hidden shadow-md group-hover:shadow-xl transition-shadow bg-muted">
              //     <Image
              //       src={manga.cover}
              //       alt={manga.title}
              //       fill
              //       sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 16vw"
              //       className="object-cover transform group-hover:scale-105 transition-transform duration-300"
              //     />
              //     {manga.score && (
              //       <div className="absolute bottom-2 right-2 bg-black/80 backdrop-blur-md px-1.5 py-0.5 rounded text-[10px] font-bold text-yellow-500 border border-yellow-500/30">
              //         ★ {manga.score.toFixed(1)}
              //       </div>
              //     )}
              //   </div>
              //   <div className="space-y-1">
              //     <h3 className="font-semibold text-sm line-clamp-1 group-hover:text-primary transition-colors">
              //       {manga.title}
              //     </h3>
              //     <p className="text-xs text-muted-foreground">
              //       {manga.year ? `${manga.year}` : "N/A"} • {manga.chapters ? `${manga.chapters} chs` : "Ongoing"}
              //     </p>
              //   </div>
              // </Link>
            ))}
          </div>
        </section>
      </div>

      <div className="container mx-auto px-4 mt-12 space-y-12">
        {/* Trending Grid */}
        <section className="space-y-4">
          <div className="flex items-center justify-between border-b border-border/40 pb-2">
            <h2 className="text-xl font-bold tracking-tight uppercase text-muted-foreground/80">
              Most Popular OAT
            </h2>
            <Link href="/trending" className="text-s text-sidebar-primary hover:underline">
              Browse all →
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
            {popularManga.slice(1).map((manga) => (
              <MangaCard key={manga.id} manga={manga} />

              // <Link
              //   key={manga.id}
              //   href={`/manga/${manga.id}`}
              //   className="group relative block space-y-2 rounded-lg p-2 border border-transparent hover:border-border/60 hover:bg-muted/30 transition-all duration-200"
              // >
              //   <div className="relative aspect-[2/3] w-full rounded-md overflow-hidden shadow-md group-hover:shadow-xl transition-shadow bg-muted">
              //     <Image
              //       src={manga.cover}
              //       alt={manga.title}
              //       fill
              //       sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 16vw"
              //       className="object-cover transform group-hover:scale-105 transition-transform duration-300"
              //     />
              //     {manga.score && (
              //       <div className="absolute bottom-2 right-2 flex items-center gap-1 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-bold text-white border border-yellow-500/30 backdrop-blur-md">
              //         <Star className="size-3 fill-yellow-400 text-yellow-400" />
              //         {manga.score.toFixed(1)}
              //       </div>

              //     )}
              //   </div>
              //   <div className="space-y-1">
              //     <h3 className="font-semibold text-sm line-clamp-1 group-hover:text-primary transition-colors">
              //       {manga.title}
              //     </h3>
              //     <p className="text-xs text-muted-foreground">
              //       {manga.year ? `${manga.year}` : "N/A"} • {manga.chapters ? `${manga.chapters} chs` : "Ongoing"}
              //     </p>
              //   </div>
              // </Link>
            ))}
          </div>
        </section>
      </div>
    </main>
  )
}
