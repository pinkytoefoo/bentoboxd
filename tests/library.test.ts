import assert from "node:assert/strict";
import { test } from "node:test";
import {
  libraryParams,
  libraryHref,
  libraryMutationInput,
} from "../lib/library/validation";
import { loginReturnTo } from "../lib/auth/paths";
test("library query parameters and links retain valid filters without unbounded page input", () => {
  assert.deepEqual(libraryParams({ status: "reading", page: "2" }), {
    status: "reading",
    page: 2,
  });
  for (const page of [
    "-1",
    "0",
    "1.5",
    "1e5",
    "Infinity",
    "99999999999999999999",
    ["2"],
  ])
    assert.equal(libraryParams({ page }).page, 1);
  assert.equal(libraryParams({ status: "unknown" }).status, "all");
  assert.equal(libraryHref("planned", 3), "/library?status=planned&page=3");
  assert.equal(libraryHref("all", 1), "/library");
  assert.equal(loginReturnTo("/library"), "/library");
});
test("entry input only accepts bounded IDs and known statuses; identity is not client supplied", () => {
  assert.equal(
    libraryMutationInput.safeParse({ mangaId: 0, status: "reading" }).success,
    false
  );
  assert.equal(
    libraryMutationInput.safeParse({ mangaId: 1, status: "paused" }).success,
    false
  );
  assert.equal(
    libraryMutationInput.safeParse({ mangaId: 2147483648, status: null })
      .success,
    false
  );
  assert.deepEqual(
    libraryMutationInput.parse({ mangaId: 1, status: null, userId: "other" }),
    { mangaId: 1, status: null }
  );
});
