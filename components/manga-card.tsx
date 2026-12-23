import Image from "next/image";
import Link from "next/link";

import { Star } from "lucide-react";
import type { Manga } from "@/types/manga";

type MangaCardProps = {
  manga: Manga;
  average?: number;
};

export function MangaCard({ manga, average }: MangaCardProps) {
  return (
    <Link
      title={manga.title}
      href={`/manga/${manga.id}`}
      className="group block min-w-0"
    >
      <div className="book">
        <Image
          src={manga.cover}
          alt=""
          fill
          sizes="(max-width: 640px) 30vw, (max-width: 900px) 22vw, 182px"
          className="object-cover"
        />
      </div>
      <p className="mt-3 line-clamp-2 text-sm leading-snug font-bold tracking-tight normal-case underline-offset-4 group-hover:underline sm:text-base">
        {manga.title}
      </p>
      <CatalogRating average={average} />
    </Link>
  );
}

export function CatalogRating({ average }: { average?: number }) {
  if (average == null) return null;
  return (
    <span
      role="img"
      className="mt-1 inline-flex items-center gap-1 text-sm font-medium tabular-nums"
      aria-label={`Community rating: ${average.toFixed(2)} out of 5`}
    >
      <Star
        aria-hidden="true"
        className="size-4 fill-current text-foreground"
      />
      {average.toFixed(2)}
    </span>
  );
}
