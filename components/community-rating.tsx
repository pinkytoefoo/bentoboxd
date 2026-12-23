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
      className="max-w-lg space-y-4"
      aria-labelledby="community-rating-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="community-rating-heading" className="text-xl font-bold">
            Community rating
          </h2>
          {summary.count > 0 && (
            <p className="mt-1 text-sm text-muted-foreground">
              {summary.count.toLocaleString()}{" "}
              {summary.count === 1 ? "rating" : "ratings"} on bentoboxd
            </p>
          )}
        </div>
        {summary.average === null ? (
          <p className="text-sm text-muted-foreground">No ratings yet</p>
        ) : (
          <div className="flex items-center gap-3">
            <RatingStars value={summary.average} />
            <span className="text-3xl font-bold tracking-tight tabular-nums">
              {summary.average.toFixed(2)}
              <span className="text-sm font-normal text-muted-foreground">
                {" "}
                / 5
              </span>
            </span>
          </div>
        )}
      </div>
      {summary.count > 0 && (
        <>
          <div className="flex h-24 items-end gap-1.5" aria-hidden="true">
            {summary.buckets.map((count, i) => (
              <div
                key={i}
                className="flex h-full min-w-0 flex-1 flex-col justify-end gap-1"
                title={`${(i + 1) / 2} stars: ${count} ratings`}
              >
                <div
                  className="min-h-0.5 rounded-t-sm bg-primary/85"
                  style={{ height: `${(count / max) * 70}%` }}
                />
                <span className="text-center text-sm text-muted-foreground">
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
        </>
      )}
    </section>
  );
}
