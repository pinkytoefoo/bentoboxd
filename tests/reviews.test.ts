import assert from "node:assert/strict";
import { test } from "node:test";
import { reviewCursor, reviewPageHref } from "../lib/reviews/pagination";

test("review cursor URLs preserve the selected page and independent profile filters", () => {
  const cursor = {
    createdAt: "2026-12-18T01:02:03.000Z",
    id: "123e4567-e89b-42d3-a456-426614174000",
  };
  const href = reviewPageHref("/u/reader", "ratingsPage=2", cursor);
  const url = new URL(href, "https://example.test");
  assert.equal(url.pathname, "/u/reader");
  assert.equal(url.searchParams.get("ratingsPage"), "2");
  assert.equal(url.hash, "#reviews");
  assert.deepEqual(reviewCursor(Object.fromEntries(url.searchParams)), cursor);
  assert.equal(
    reviewPageHref("/u/reader", url.search.slice(1), null),
    "/u/reader?ratingsPage=2#reviews"
  );
  assert.equal(reviewPageHref("/manga/42", "", null), "/manga/42#reviews");
  for (const invalid of [
    {},
    { reviewAfter: cursor.createdAt, reviewId: "invalid" },
    { reviewAfter: [cursor.createdAt], reviewId: cursor.id },
  ])
    assert.equal(reviewCursor(invalid), null);
});
