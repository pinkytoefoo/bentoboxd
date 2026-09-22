// app/manga/[id]/page.tsx
import Image from "next/image"
import { notFound } from "next/navigation"
import { getManga } from "@/lib/anilist/manga"

type MangaPageProps = {
  params: Promise<{
    id: string
  }>
}

export default async function MangaPage({ params }: MangaPageProps) {
  const { id } = await params
  const mangaId = Number(id)

  if (!Number.isInteger(mangaId)) {
    notFound()
  }

  const manga = await getManga(mangaId)

  if (!manga) {
    notFound()
  }

  return (
    <main className="min-h-screen bg-background text-foreground relative pb-16">
      {/* Blurred Hero Backdrop Canvas */}
      <div className="absolute top-0 left-0 w-full h-[400px] z-0 overflow-hidden">
        <Image
          src={manga.cover}
          alt=""
          fill
          priority
          className="object-cover blur-3xl opacity-15 scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
      </div>

      <div className="container mx-auto px-4 pt-24 relative z-10">
        <div className="grid gap-8 md:grid-cols-[280px_1fr]">

          {/* Left Column: Cover & Quick Actions Stack */}
          <div className="space-y-4 mx-auto md:mx-0 w-full max-w-[280px]">
            <div className="relative aspect-[2/3] w-full overflow-hidden rounded-lg border border-border/60 shadow-2xl bg-muted">
              <Image
                src={manga.cover}
                alt={manga.title}
                fill
                priority
                className="object-cover"
                sizes="280px"
              />
            </div>

            {/* Placeholder UI for Letterboxd Logging Actions */}
            <div className="bg-muted/40 border border-border/50 rounded-lg p-4 space-y-3 text-center">
              <button className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-medium py-2 px-4 rounded-md text-sm transition-colors">
                Log or Rate Manga
              </button>
              <div className="text-xs text-muted-foreground flex justify-around border-t border-border/40 pt-3">
                <div>
                  <div className="font-bold text-foreground">{manga.chapters ?? "—"}</div>
                  <div>Chapters</div>
                </div>
                <div className="border-r border-border/40" />
                <div>
                  <div className="font-bold text-foreground">{manga.volumes ?? "—"}</div>
                  <div>Volumes</div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Information Canvas */}
          <div className="space-y-6">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight">
                  {manga.title}
                </h1>
                {manga.year && (
                  <span className="text-xl text-muted-foreground font-light">
                    ({manga.year})
                  </span>
                )}
              </div>

              {manga.score !== undefined && (
                <div className="flex items-center gap-1.5 text-yellow-500 font-medium">
                  <span className="text-lg">★</span>
                  <span className="text-foreground font-bold">{manga.score.toFixed(1)}</span>
                  <span className="text-muted-foreground text-xs">/10 (AniList)</span>
                </div>
              )}
            </div>

            {/* Genres Tag Cloud */}
            {manga.genres && (
              <div className="flex flex-wrap gap-1.5">
                {manga.genres.map((genre) => (
                  <span
                    key={genre}
                    className="text-xs font-medium px-2.5 py-0.5 rounded-md bg-muted text-muted-foreground border border-border/40"
                  >
                    {genre}
                  </span>
                ))}
              </div>
            )}

            {/* Clean HTML Description Segment */}
            {manga.description && (
              <div className="space-y-2 border-t border-border/40 pt-4">
                <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Synopsis
                </h2>
                <div
                  className="text-sm leading-relaxed text-muted-foreground max-w-3xl prose prose-invert opacity-90"
                  dangerouslySetInnerHTML={{ __html: manga.description }}
                />
              </div>
            )}

            {/* Tags Drawer Block */}
            {manga.tags && manga.tags.length > 0 && (
              <div className="space-y-2 border-t border-border/40 pt-4">
                <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Top Themes & Tags
                </h2>
                <div className="flex flex-wrap gap-1.5 max-w-3xl">
                  {manga.tags
                    .filter((tag) => !tag.isGeneralSpoiler && !tag.isMediaSpoiler)
                    .slice(0, 8)
                    .map((tag) => (
                      <span
                        key={tag.id}
                        title={tag.description}
                        className="text-[11px] bg-muted/20 border border-border/60 hover:bg-muted/60 text-foreground/80 px-2 py-0.5 rounded cursor-help transition-colors"
                      >
                        {tag.name} {tag.rank ? `${tag.rank}%` : ""}
                      </span>
                    ))}
                </div>
              </div>
            )}
          </div>

        </div>
      </div>
    </main>
  )
}
