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
      href={`/manga/${manga.id}`}
      className="group block outline-none"
      aria-label={`View ${manga.title}`}
    >
      <Card
        className="
          overflow-hidden
          border-0
          bg-transparent
          shadow-none
          transition-all
          duration-200
          ease-out
          group-hover:-translate-y-1
          group-hover:shadow-lg
          group-focus-visible:ring-2
          group-focus-visible:ring-ring
          group-focus-visible:ring-offset-2
        "
      >
        {/* Cover */}
        <div className="relative aspect-[2/3] overflow-hidden rounded-md bg-muted">
          <Image
            src={manga.cover}
            alt={manga.title}
            fill
            className="
              object-cover
              transition-transform
              duration-300
              ease-out
              group-hover:scale-[1.025]
            "
            sizes="
              (max-width: 640px) 45vw,
              (max-width: 768px) 30vw,
              (max-width: 1024px) 23vw,
              16vw
            "
          />

          {/* Hover gradient */}
          <div
            className="
              absolute inset-x-0 bottom-0 h-24
              bg-gradient-to-t from-black/70 to-transparent
              opacity-0
              transition-opacity
              duration-200
              group-hover:opacity-100
            "
          />

          {/* Score */}
          {manga.score !== undefined && (
            <div
              className="
                absolute right-2 top-2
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

          {/* Status */}
          {manga.status && (
            <Badge
              variant="secondary"
              className="
                absolute bottom-2 left-2
                translate-y-1
                opacity-0
                transition-all
                duration-200
                group-hover:translate-y-0
                group-hover:opacity-100
              "
            >
              {manga.status}
            </Badge>
          )}
        </div>

        {/* Info */}
        <div className="space-y-1.5 pt-2.5">
          <h3
            className="
              line-clamp-2
              text-sm
              font-semibold
              leading-tight
              transition-colors
              group-hover:text-primary
            "
          >
            {manga.title}
          </h3>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {manga.year && <span>{manga.year}</span>}

            {manga.year && manga.volumes && <span>•</span>}

            {manga.volumes && (
              <span>{manga.volumes} vols</span>
            )}
          </div>

          {manga.genres && manga.genres.length > 0 && (
            <div className="flex gap-1 overflow-hidden">
              {manga.genres.slice(0, 2).map((genre) => (
                <span
                  key={genre}
                  className="truncate text-[11px] text-muted-foreground"
                >
                  #{genre}
                </span>
              ))}
            </div>
          )}
        </div>
      </Card>
    </Link>
  )
}
