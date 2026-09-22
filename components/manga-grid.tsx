// components/manga/manga-grid.tsx

import type { Manga } from "@/types/manga"
import { MangaCard } from "@/components/manga-card"

type MangaGridProps = {
  manga: Manga[]
  className?: string
}

export function MangaGrid({
  manga,
  className,
}: MangaGridProps) {
  return (
    <div
      className={[
        "grid grid-cols-2 gap-x-4 gap-y-8",
        "sm:grid-cols-3",
        "md:grid-cols-4",
        "lg:grid-cols-5",
        "xl:grid-cols-6",
        className,
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {manga.map((item) => (
        <MangaCard
          key={item.id}
          manga={item}
        />
      ))}
    </div>
  )
}
