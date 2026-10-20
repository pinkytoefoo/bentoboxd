import Image from "next/image"
import Link from "next/link"
import { Star } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import type { Manga } from "@/types/manga"

type MangaCardProps = {
  manga: Manga
}

export function MangaCard({ manga }: MangaCardProps) {
  return (
    <Link
        key={manga.id}
        href={`/manga/${manga.id}`}
        className="group relative block space-y-2 rounded-lg p-2 border border-transparent hover:border-border/60 hover:bg-muted/30 transition-all duration-200"
      >
        <div className="relative aspect-[2/3] w-full rounded-md overflow-hidden shadow-md group-hover:shadow-xl transition-shadow bg-muted">
          <Image
            src={manga.cover}
            alt={manga.title}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 16vw"
            className="object-cover transform group-hover:scale-105 transition-transform duration-300"
          />
          {manga.score !== undefined && (
          <div
            className="
              absolute right-2 bottom-2
              flex items-center gap-1
              rounded-full
              bg-black/70
              px-2 py-1
              text-xs font-medium text-white
              backdrop-blur-sm
            "
          >
            <Star className="size-3 fill-yellow-400 text-yellow-400" />
            {manga.score.toFixed(1)}
          </div>
        )}
        </div>
        <div className="space-y-1">
          <h3 className="font-semibold text-sm line-clamp-1 group-hover:text-primary transition-colors">
            {manga.title}
          </h3>
          <p className="text-xs text-muted-foreground">
            {manga.year ? `${manga.year}` : "N/A"} • {manga.chapters ? `${manga.chapters} chs` : "Ongoing"}
          </p>
        </div>
    </Link>
  )
}
