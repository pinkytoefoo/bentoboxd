"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Composer, CommentItem } from "@/app/manga/[id]/_components/comments";
import { reviewPageHref } from "@/lib/reviews/pagination";
import { RatingStars } from "./rating-stars";
import type { ReviewPage, ReviewView } from "@/lib/reviews/queries";

const revision = (item: ReviewView) =>
  `${item.id}:${item.updatedAt}:${item.reported}`;
export function Reviews({
  initial,
  cursor = null,
  signedIn,
  reference,
  ownReview,
}: {
  initial: ReviewPage;
  cursor?: ReviewPage["next"];
  signedIn: boolean;
  reference?: string;
  ownReview?: ReviewView | null;
}) {
  const pathname = usePathname();
  const search = useSearchParams();
  const page = initial;
  const display = (item: ReviewView) => (
    <div key={revision(item)} className="space-y-3 py-5 first:pt-0">
      <div className="flex flex-wrap items-center gap-3">
        {!reference && (
          <Link
            href={`/manga/${item.mangaId}#reviews`}
            className="text-sm font-medium hover:underline"
          >
            {item.title}
          </Link>
        )}
        {item.score !== null && (
          <div className="flex items-center gap-2">
            <RatingStars value={item.score / 2} />
            <span className="text-xs text-muted-foreground">
              {item.score / 2} / 5
            </span>
          </div>
        )}
      </div>
      <CommentItem
        item={item}
        reference={String(item.mangaId)}
        signedIn={signedIn}
        review
      />
    </div>
  );
  return (
    <section
      id="reviews"
      aria-labelledby="reviews-heading"
      className="scroll-mt-24 space-y-6 border-t pt-8"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="reviews-heading" className="text-xl font-semibold">
          Reviews
        </h2>
        <span className="text-xs text-muted-foreground">Newest first</span>
      </div>
      {reference &&
        (signedIn ? (
          ownReview ? (
            <div className="space-y-3 rounded-lg border p-4">
              <p className="text-xs text-muted-foreground">Your review</p>
              {display(ownReview)}
            </div>
          ) : (
            <Composer reference={reference} review />
          )
        ) : (
          <p className="text-sm text-muted-foreground">
            <Link href="/auth/login" className="underline">
              Sign in
            </Link>{" "}
            to write a review.
          </p>
        ))}
      <div className="divide-y">
        {page.items
          .filter((item) => !reference || item.id !== ownReview?.id)
          .map(display)}
      </div>
      {!page.items.length && !ownReview && (
        <p className="text-sm text-muted-foreground">
          {cursor ? "No reviews on this page." : "No reviews yet."}
        </p>
      )}
      {(cursor || page.next) && (
        <nav
          aria-label="Reviews pagination"
          className="flex items-center justify-between text-sm"
        >
          {cursor ? (
            <Link
              href={reviewPageHref(pathname, search.toString(), null)}
              className="underline"
            >
              Newest reviews
            </Link>
          ) : (
            <span />
          )}
          {page.next && (
            <Link
              href={reviewPageHref(pathname, search.toString(), page.next)}
              className="underline"
            >
              Next reviews
            </Link>
          )}
        </nav>
      )}
    </section>
  );
}
