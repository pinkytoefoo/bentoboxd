import { RatingStars } from "./rating-stars";
import type { ratingSummary } from "@/lib/ratings/validation";

export function CommunityRating({
  summary,
}: {
  summary: ReturnType<typeof ratingSummary>;
}) {
  const max = Math.max(1, ...summary.buckets);
  return (
    <section
      className="mt-4 max-w-sm space-y-1"
      aria-labelledby="community-rating-heading"
    >
      <h2 id="community-rating-heading" className="text-sm font-semibold">
        Community rating
      </h2>
      {summary.average === null ? (
        <p className="text-sm text-muted-foreground">No ratings yet</p>
      ) : (
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
          <span aria-hidden="true" className="hidden min-[480px]:inline-flex">
            <RatingStars value={summary.average} />
          </span>
          <span className="font-bold tabular-nums">
            {summary.average.toFixed(2)} / 5
          </span>
          <span className="text-sm text-muted-foreground">
            {summary.count.toLocaleString()}{" "}
            {summary.count === 1 ? "rating" : "ratings"}
          </span>
        </div>
      )}
      {summary.count > 0 && (
        <details>
          <summary className="w-fit cursor-pointer py-2 text-sm font-medium underline-offset-4 hover:underline">
            Rating breakdown
          </summary>
          <div
            className="flex h-20 items-end gap-0.5 sm:gap-1.5"
            aria-hidden="true"
          >
            {summary.buckets.map((count, i) => (
              <div
                key={i}
                className="flex h-full min-w-0 flex-1 flex-col justify-end gap-1"
                title={`${(i + 1) / 2} stars: ${count} ratings`}
              >
                <div
                  className="min-h-0.5 bg-primary/85"
                  style={{ height: `${(count / max) * 70}%` }}
                />
                <span className="text-center text-xs text-muted-foreground tabular-nums">
                  {(i + 1) / 2}
                </span>
              </div>
            ))}
          </div>
          <table className="sr-only">
            <caption>Rating distribution</caption>
            <thead>
              <tr>
                <th>Stars</th>
                <th>Ratings</th>
              </tr>
            </thead>
            <tbody>
              {summary.buckets.map((count, i) => (
                <tr key={i}>
                  <th>{(i + 1) / 2}</th>
                  <td>{count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </section>
  );
}
