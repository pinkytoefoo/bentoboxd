"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { CatalogRating } from "@/components/manga-card";
import type { Manga } from "@/types/manga";
import readingRoom from "@/app/reading-room.module.css";
import styles from "./spotlight.module.css";

export function Spotlight({
  items,
}: {
  items: (Manga & {
    description?: string;
    average?: number;
    scoreSource?: string;
  })[];
}) {
  const [index, setIndex] = useState(0);
  const current = index % items.length;
  const manga = items[current];
  const href = `/manga/${manga.id}`;
  const move = (step: number) =>
    setIndex((i) => (i + items.length + step) % items.length);

  return (
    <section aria-label="Featured manga" className={styles.spread}>
      <Link
        href={href}
        className={styles.cover}
        aria-label={`View ${manga.title}`}
      >
        <Image
          src={manga.cover}
          alt=""
          fill
          loading="eager"
          fetchPriority={current === 0 ? "high" : "auto"}
          sizes="(max-width: 320px) 88px, (max-width: 570px) 28vw, (max-width: 719px) 160px, (max-width: 1150px) 20vw, 230px"
        />
      </Link>
      <div className={styles.copy}>
        <header className={styles.identity}>
          <p className="text-sm font-medium text-muted-foreground">
            Featured manga
          </p>
          <h2
            className={`${readingRoom.display} ${styles.title}`}
            data-long={manga.title.length > 32 ? "" : undefined}
          >
            {manga.title}
          </h2>
          <p className="text-sm text-muted-foreground sm:text-base">
            {[manga.year, ...(manga.genres ?? []).slice(0, 3)]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-sm">
            <CatalogRating average={manga.average} />
            {manga.score != null && manga.scoreSource && (
              <span className="text-muted-foreground normal-case tabular-nums">
                {manga.scoreSource} {manga.score.toFixed(1)} / 10
              </span>
            )}
          </div>
        </header>
        {manga.description && (
          <p className={styles.description}>{manga.description}</p>
        )}
        <div className={styles.actions}>
          <Link
            className={styles.open}
            href={href}
            aria-label={`View manga: ${manga.title}`}
          >
            View manga
          </Link>
          {items.length > 1 && (
            <div
              className={styles.controls}
              role="group"
              aria-label="Choose featured manga"
            >
              <button
                type="button"
                aria-label="Previous featured manga"
                onClick={() => move(-1)}
              >
                <ChevronLeft size={19} aria-hidden="true" />
              </button>
              <span className="text-sm whitespace-nowrap text-muted-foreground tabular-nums">
                {current + 1} of {items.length}
              </span>
              <button
                type="button"
                aria-label="Next featured manga"
                onClick={() => move(1)}
              >
                <ChevronRight size={19} aria-hidden="true" />
              </button>
              <span role="status" className="sr-only">
                {manga.title}, {current + 1} of {items.length}
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
