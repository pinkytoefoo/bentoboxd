
import Image from "next/image"
import { notFound } from "next/navigation"
import { getManga } from "@/lib/anilist/manga"
import { Star } from "lucide-react"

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
      {/* banner */}
      <div className="absolute inset-x-0 top-0 h-[520px] overflow-hidden">
        <Image
          src={manga.banner}
          alt=""
          fill
          priority
          className="object-cover object-center scale-105 opacity-50"
          sizes="100vw"
        />

        {/* Darken the banner */}
        <div className="absolute inset-0 bg-background/30" />

        {/* Fade into page background */}
        <div className="absolute inset-0 bg-gradient-to-b from-background/10 via-background/50 to-background" />

        {/* Slight side vignette */}
        <div className="absolute inset-0 bg-gradient-to-r from-background/30 via-transparent to-background/30" />
      </div>
      <div className="max-w-5xl mx-auto px-4 pt-24 relative z-10">
        <div className="grid gap-8 md:grid-cols-[280px_1fr] items-start">
          <div className="space-y-4 mx-auto md:mx-0 w-full max-w-280px">
            <div className="relative aspect-2/3 w-full overflow-hidden rounded-lg border border-border/60 shadow-2xl bg-muted">
              <Image
                src={manga.cover}
                alt={manga.title}
                fill
                priority
                className="object-cover"
                sizes="280px"
              />
            </div>

            <div className="bg-muted/40 border border-border/50 rounded-lg p-4 space-y-3 text-center">
              <button className="w-full flex items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-sm transition-all hover:bg-primary/90 hover:shadow-md active:scale-[0.98]">
                <Star className="h-4 w-4 fill-transparent text-amber-400" />
                <span>Log or Rate Manga</span>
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
                <div className="flex items-center gap-1.5 font-medium">
                  <span className="text-lg text-yellow-500">★</span>
                  <span className="text-foreground font-bold">{manga.score.toFixed(1)}</span>
                  <span className="text-muted-foreground text-xs">/10 (AniList)</span>
                </div>
              )}
            </div>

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

            {manga.description && (
              <div className="space-y-2 border-t border-border/40 pt-4">
                <h2 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Synopsis
                </h2>
                {/* since description comes as html, i gotta use dangerouslySetInnerHTML */}
                {/* might change to parsed text later on */}
                <div
                  className="text-sm leading-relaxed text-muted-foreground max-w-3xl prose prose-invert opacity-90"
                  dangerouslySetInnerHTML={{ __html: manga.description }}
                  />
              </div>
            )}

            {/* tags block */}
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
                        {tag.name}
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
