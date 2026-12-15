import Image from "next/image";
import Link from "next/link";
import { Star } from "lucide-react";

import type { Manga } from "@/types/manga";

type MangaCardProps = {
  manga: Manga;
};

export function MangaCard({ manga }: MangaCardProps) {
  return (
    <Link
      key={manga.id}
      href={`/manga/${manga.id}`}
      className="group relative block space-y-2 rounded-lg border border-transparent p-2 transition-all duration-200 hover:border-border/60 hover:bg-muted/30"
    >
      <div className="relative aspect-[2/3] w-full overflow-hidden rounded-md bg-muted shadow-md transition-shadow group-hover:shadow-xl">
        <Image
          src={manga.cover}
          alt={manga.title}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 25vw, 16vw"
          className="transform object-cover transition-transform duration-300 group-hover:scale-105"
        />
        {manga.score !== undefined && (
          <div
            title="External catalog score"
            className="absolute right-2 bottom-2 flex items-center gap-1 rounded-full bg-black/70 px-2 py-1 text-xs font-medium text-white backdrop-blur-sm"
          >
            <Star className="size-3 fill-yellow-400 text-yellow-400" />
            {manga.score.toFixed(1)}
          </div>
        )}
      </div>
      <div className="space-y-1">
        <h3 className="line-clamp-1 text-sm font-semibold transition-colors group-hover:text-primary">
          {manga.title}
        </h3>
        <p className="text-xs text-muted-foreground">
          {manga.year ? `${manga.year}` : "Year unknown"} •{" "}
          {manga.chapters !== undefined
            ? `${manga.chapters} chs`
            : "Chapters unknown"}
        </p>
      </div>
    </Link>
  );
}
