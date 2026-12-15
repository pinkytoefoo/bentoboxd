import assert from "node:assert/strict";
import { test } from "node:test";
import { profileInput, validAvatar } from "../lib/profiles/validation";

test("profile text and pins enforce boundaries without accepting a user identity", () => {
  const input = {
    displayName: "  Reader  ",
    bio: "  Hello\nworld  ",
    pins: ["42", "mangabaka-5"],
    userId: "someone-else",
  };
  const parsed = profileInput.parse(input);
  assert.equal(parsed.displayName, "Reader");
  assert.equal(parsed.bio, "Hello\nworld");
  assert.equal("userId" in parsed, false);
  assert.equal(parsed.avatar, undefined);
  for (const change of [
    { displayName: " " },
    { displayName: "x".repeat(61) },
    { bio: "x".repeat(501) },
    { pins: ["1", "2", "3", "4", "5"] },
    { pins: ["1", "1"] },
    { pins: ["../1"] },
  ])
    assert.equal(
      profileInput.safeParse({ ...input, ...change }).success,
      false
    );
  assert.equal(profileInput.parse({ ...input, avatar: null }).avatar, null);
});

test("avatars accept raster signatures and reject external URLs, SVG, malformed and oversized content", () => {
  const png =
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aB5sAAAAASUVORK5CYII=";
  assert.equal(validAvatar(png), true);
  for (const value of [
    "https://example.com/avatar.png",
    "javascript:alert(1)",
    "data:image/svg+xml;base64,PHN2Zz4=",
    "data:image/png;base64,bm90LWFuLWltYWdl",
    "data:image/webp;base64," + Buffer.alloc(200001).toString("base64"),
  ])
    assert.equal(validAvatar(value), false);
});
