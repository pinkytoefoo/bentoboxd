import assert from "node:assert/strict";
import { test } from "node:test";
import { inspectText, normalizedText } from "../lib/moderation/text-checks";

test("Obscenity flags profanity and obfuscation without changing text", () => {
  assert.ok(
    inspectText("You are a fucking idiot").reasons.includes("profanity")
  );
  assert.ok(inspectText("What the fuuuuuck").reasons.includes("profanity"));
  for (const text of [
    "The pen is mightier than the sword",
    "I love grapes",
    "A classic manga with great pacing",
  ])
    assert.deepEqual(inspectText(text).reasons, []);
});
test("links include protocols, www and bare domains, but not email addresses", () => {
  assert.deepEqual(
    inspectText("https://a.test http://b.test www.c.test").reasons,
    []
  );
  assert.ok(
    inspectText(
      "https://a.test http://b.test www.c.test d.test/path"
    ).reasons.includes("excessive_links")
  );
  assert.deepEqual(
    inspectText("a@example.com b@example.net c@example.org d@example.test")
      .reasons,
    []
  );
});
test("duplicate fingerprints fold whitespace, case, invisible characters and Unicode widths", () => {
  assert.equal(normalizedText("  HELLO\n wＯrld\u200b! "), "hello world!");
  assert.equal(
    inspectText("This manga has lovely pacing.").fingerprint,
    inspectText("THIS manga\n has lovely pacing.").fingerprint
  );
  assert.notEqual(
    inspectText("This manga has lovely pacing.").contentHash,
    inspectText("THIS manga\n has lovely pacing.").contentHash
  );
  assert.equal(inspectText("Agreed!").duplicateEligible, false);
});
