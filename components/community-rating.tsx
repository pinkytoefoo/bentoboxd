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
      className="space-y-4 rounded-xl border border-border/70 p-5"
      aria-labelledby="community-rating-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="community-rating-heading" className="text-base font-semibold">
            Community rating
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            {summary.count.toLocaleString()}{" "}
            {summary.count === 1 ? "rating" : "ratings"} on bentoboxd
          </p>
        </div>
        {summary.average === null ? (
          <p className="text-sm text-muted-foreground">No ratings yet</p>
        ) : (
          <div className="flex items-center gap-3">
            <RatingStars value={summary.average} />
            <span className="text-xl font-semibold tabular-nums">
              {summary.average.toFixed(2)}
              <span className="text-xs font-normal text-muted-foreground">
                {" "}
                / 5
              </span>
            </span>
          </div>
        )}
      </div>
      {summary.count > 0 && (
        <>
          <div className="flex h-20 items-end gap-1.5" aria-hidden="true">
            {summary.buckets.map((count, i) => (
              <div
                key={i}
                className="flex h-full flex-1 flex-col justify-end gap-1"
                title={`${(i + 1) / 2} stars: ${count} ratings`}
              >
                <div
                  className="min-h-0.5 rounded-t-sm bg-primary/70"
                  style={{ height: `${(count / max) * 70}%` }}
                />
                <span className="text-center text-[10px] text-muted-foreground">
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
