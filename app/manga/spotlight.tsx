"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { BookOpen, ChevronLeft, ChevronRight } from "lucide-react";
import { CatalogRating } from "@/components/manga-card";
import type { Manga } from "@/types/manga";
import styles from "./spotlight.module.css";

export function Spotlight({
  items,
}: {
  items: (Manga & { description?: string; average?: number })[];
}) {
  const [index, setIndex] = useState(0);
  const current = index % items.length;
  const manga = items[current];
  const href = "/manga/" + manga.id;
  const move = (step: number) =>
    setIndex((i) => (i + items.length + step) % items.length);
  return (
    <section aria-label="Featured manga" className={styles.spread}>
      <div className="min-w-0">
        <div aria-live="polite" aria-atomic="true">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-semibold">
            <CatalogRating average={manga.average} />
            {manga.score != null && (
              <span className="normal-case">
                <span className="text-muted-foreground">MangaBaka</span>{" "}
                {manga.score.toFixed(1)} / 10
              </span>
            )}
          </div>
          <h2 className={styles.title} data-long={manga.title.length > 16}>
            <Link className="line-clamp-2 normal-case" href={href}>
              {manga.title}
            </Link>
          </h2>
          <p className="line-clamp-1 text-sm font-medium sm:text-base">
            {[manga.year, ...(manga.genres ?? []).slice(0, 3)]
              .filter(Boolean)
              .join("  ·  ")}
          </p>
          {manga.description && (
            <p className="mt-3 line-clamp-2 max-w-[48ch] text-sm leading-relaxed text-muted-foreground normal-case sm:line-clamp-3 lg:text-base">
              {manga.description}
            </p>
          )}
        </div>
        <div className="mt-5 flex items-center gap-3 lg:mt-7 lg:gap-6">
          <Link className="action" href={href}>
            <BookOpen size={17} aria-hidden />
            View manga
          </Link>
          {items.length > 1 && (
            <div className={styles.controls}>
              <button
                aria-label="Previous featured manga"
                onClick={() => move(-1)}
              >
                <ChevronLeft size={19} />
              </button>
              <span className="text-sm font-semibold tabular-nums">
                {current + 1}{" "}
                <span className="font-normal text-muted-foreground">
                  / {items.length}
                </span>
              </span>
              <button aria-label="Next featured manga" onClick={() => move(1)}>
                <ChevronRight size={19} />
              </button>
            </div>
          )}
        </div>
      </div>
      <div className={styles.art}>
        {(items.length > 2
          ? [-1, 0, 1]
          : items.length === 2
            ? [0, 1]
            : [0]
        ).map((offset) => {
          const i = (current + offset + items.length) % items.length;
          const item = items[i];
          const cover = (
            <Image
              src={item.cover}
              alt=""
              fill
              priority={offset === 0}
              sizes="(max-width:767px) 40vw, (max-width:1100px) 20vw, 230px"
              className="object-cover"
            />
          );
          return offset === 0 ? (
            <Link
              href={href}
              key={offset}
              aria-label={"Featured manga: " + item.title}
              className={styles.front}
            >
              {cover}
            </Link>
          ) : (
            <button
              type="button"
              key={offset}
              aria-label={"Feature " + item.title}
              className={offset === 1 ? styles.right : styles.left}
              onClick={() => setIndex(i)}
            >
              {cover}
            </button>
          );
        })}
      </div>
    </section>
  );
}
