import assert from "node:assert/strict";
import { test } from "node:test";
import { isAdminId, moderationInput } from "../lib/moderation/policy";

test("admin allowlist fails closed and matches full stable IDs", () => {
  assert.equal(isAdminId("owner", ""), false);
  assert.equal(isAdminId("owner", " someone, owner ,second"), true);
  assert.equal(isAdminId("own", "owner"), false);
  assert.equal(isAdminId("OWNER", "owner"), false);
  assert.equal(isAdminId("", ", ,"), false);
});
test("moderation validates action IDs and requires a bounded reason", () => {
  assert.equal(
    moderationInput.safeParse({
      action: "suspend",
      id: "user-id",
      reason: "Spam",
    }).success,
    true
  );
  assert.equal(
    moderationInput.safeParse({
      action: "grantAdmin",
      id: "user-id",
      reason: "Spam",
    }).success,
    false
  );
  assert.equal(
    moderationInput.safeParse({ action: "hide", id: "user-id", reason: "Spam" })
      .success,
    false
  );
  assert.equal(
    moderationInput.safeParse({ action: "suspend", id: "user-id", reason: " " })
      .success,
    false
  );
  assert.equal(
    moderationInput.safeParse({
      action: "suspend",
      id: "user-id",
      reason: "a".repeat(501),
    }).success,
    false
  );
  assert.equal(
    "actorId" in
      moderationInput.parse({
        action: "suspend",
        id: "user-id",
        reason: "Spam",
        actorId: "spoofed",
      }),
    false
  );
});
