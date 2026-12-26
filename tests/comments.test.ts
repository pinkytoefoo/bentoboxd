import assert from "node:assert/strict";
import { test } from "node:test";
import {
  commentInput,
  editCommentInput,
  reportInput,
  commentCursor,
} from "../lib/comments/validation";
const id = "123e4567-e89b-42d3-a456-426614174000";
test("comments enforce text, IDs, spoiler flags and ignore untrusted ownership", () => {
  const input = {
    reference: "mangabaka-42",
    id,
    parentId: null,
    body: "  hello  ",
    isSpoiler: false,
    authorId: "victim",
  };
  assert.equal(commentInput.parse(input).body, "hello");
  assert.equal(
    commentInput.safeParse({ ...input, reference: "anilist-42" }).success,
    true
  );
  assert.equal(commentInput.parse(input).kind, "comment");
  assert.equal(commentInput.parse({ ...input, kind: "review" }).kind, "review");
  assert.equal(
    commentInput.safeParse({ ...input, kind: "invalid" }).success,
    false
  );
  assert.equal("authorId" in commentInput.parse(input), false);
  for (const changes of [
    { body: " " },
    { body: "x".repeat(3001) },
    { id: "bad" },
    { parentId: "bad" },
    { isSpoiler: "false" },
    { reference: "../42" },
  ])
    assert.equal(
      commentInput.safeParse({ ...input, ...changes }).success,
      false
    );
  assert.equal(editCommentInput.parse(input).id, id);
  assert.equal(
    "kind" in editCommentInput.parse({ ...input, kind: "review" }),
    false
  );
  assert.equal(
    reportInput.safeParse({ id, reason: "spam", details: "" }).success,
    true
  );
  assert.equal(
    reportInput.safeParse({ id, reason: "invalid", details: "" }).success,
    false
  );
  assert.equal(
    commentCursor.safeParse({ id, createdAt: new Date().toISOString() })
      .success,
    true
  );
});
