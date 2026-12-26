import assert from "node:assert/strict";
import { test } from "node:test";
import { ratingInput, ratingSummary } from "../lib/ratings/validation";

test("accepts exactly ten half-star units and null removal", () => {
  for (const reference of ["42", "anilist-42", "mangabaka-42"])
    for (let score = 1; score <= 10; score++)
      assert.equal(
        ratingInput.safeParse({ reference, score }).success,
        true
      );
  assert.equal(
    ratingInput.safeParse({ reference: "42", score: null }).success,
    true
  );
  for (const score of [0, -1, 11, 1.5, "5", undefined, NaN, Infinity])
    assert.equal(
      ratingInput.safeParse({ reference: "42", score }).success,
      false
    );
  for (const reference of ["", "-1", "../42"])
    assert.equal(ratingInput.safeParse({ reference, score: 5 }).success, false);
});

test("community averages use five-star units without inventing a zero vote", () => {
  assert.equal(ratingSummary(0, 0).average, null);
  assert.equal(ratingSummary(1, 1).average, 0.5);
  assert.equal(ratingSummary(19, 2).average, 4.75);
  assert.equal(ratingSummary(10, 1).average, 5);
  assert.equal(ratingSummary(0, 0).buckets.length, 10);
});
