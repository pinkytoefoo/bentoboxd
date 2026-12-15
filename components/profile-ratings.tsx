import Image from "next/image";
import Link from "next/link";
import { RatingStars } from "./rating-stars";
import type { getProfileRatings } from "@/lib/ratings/queries";

export function ProfileRatings({
  data,
  page,
  basePath,
}: {
  data: Awaited<ReturnType<typeof getProfileRatings>>;
  page: number;
  basePath: string;
}) {
  return (
    <section id="ratings" className="scroll-mt-24 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">
          Ratings{" "}
          <span className="ml-1 text-sm font-normal text-muted-foreground">
            {data.count}
          </span>
        </h2>
        {data.average !== null && (
          <p className="text-sm text-muted-foreground">
            Average {data.average.toFixed(2)} / 5
          </p>
        )}
      </div>
      {data.items.length ? (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4 lg:grid-cols-6">
          {data.items.map((item) => (
            <li key={item.mangaId}>
              <Link
                href={`/manga/${item.mangaId}`}
                className="group block space-y-2 rounded-lg focus-visible:ring-2 focus-visible:ring-primary"
              >
                <div className="relative aspect-[2/3] overflow-hidden rounded-lg bg-muted">
                  <Image
                    src={item.cover}
                    alt={item.title}
                    fill
                    sizes="(max-width: 640px) 45vw, 160px"
                    className="object-cover transition group-hover:opacity-80"
                  />
                </div>
                <p className="line-clamp-2 text-sm font-medium">{item.title}</p>
                <div className="flex flex-wrap items-center gap-1.5">
                  <RatingStars value={item.score / 2} />
                  <span className="text-xs text-muted-foreground">
                    {item.score / 2}
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">
          {data.count ? "No ratings on this page." : "No manga rated yet."}
        </p>
      )}
      {(page > 1 || data.hasNextPage) && (
        <nav
          aria-label="Ratings pagination"
          className="flex items-center justify-between text-sm"
        >
          {page > 1 ? (
            <Link
              href={`${basePath}?ratingsPage=${page - 1}#ratings`}
              className="underline"
            >
              Previous
            </Link>
          ) : (
            <span />
          )}
          <span className="text-muted-foreground">Page {page}</span>
          {data.hasNextPage ? (
            <Link
              href={`${basePath}?ratingsPage=${page + 1}#ratings`}
              className="underline"
            >
              Next
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </section>
  );
}
