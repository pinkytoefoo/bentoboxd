# Profile customization

## Implemented behavior

`/profile` includes a minimal editor for display name, avatar, bio and up to four ordered favorite manga. The existing username and public URL remain stable. Names support 1–60 characters; bios support up to 500 characters and preserve line breaks. All user text is rendered as text, including markup-like strings.

Avatars accept PNG, JPEG or WebP files up to 5 MB. The browser decodes and center-crops the image into a 256px square before saving compressed image data. The server independently verifies supported raster signatures, base64 encoding and a 200 KB decoded-size limit. No external upload service or image URL fetching is required. Removing an avatar explicitly selects the initials fallback, including for accounts that originally had an OAuth avatar. A failed image load also falls back to initials.

Pinned favorites use catalog search, support left/right ordering and explicit unpinning, and are independent of ratings and bookmarks. Duplicate works and more than four pins are rejected on the server. Existing catalog mappings are reused. A new manga is validated through the catalog before an internal record is assigned.

Public profiles display the saved avatar, display name, username, bio, ordered favorite covers, ratings and library shelves. Anonymous visitors can view them. Settings in the profile menu now opens `/account`, which links back to the profile editor.

## Persistence and authorization

Definitions: `drizzle/schemas/profile.ts`. `user_profile` stores customization separately from authentication identity; `profile_pin` stores slots 0–3 with unique user/manga pairs. Names and avatars are read directly from these tables, avoiding stale authentication cookie data after editing.

All actions obtain the owner ID from the server session. Untrusted IDs in request bodies are not used. Saves transactionally replace customization and pin order under a per-user transaction lock. Missing avatar input retains the existing avatar; explicit null removes it. Failed saves retain editable draft values. Search and save requests have database-backed per-account limits (20 searches and 10 saves per minute).

Avatar data is bounded and stored inline for the MVP. Object storage can replace this field behind the same profile model later if needed.

## Migration and checks

Run `npm run db:migrate:profiles` against each deployment database before using the feature. This additive migration creates tables/indexes and backfills at most four legacy `manga_entry.is_favorite` records per user once. A marker prevents reruns from resurrecting unpinned manga. Existing user, library and rating data are preserved. Applied successfully to the configured database during implementation.

- `npm run test:profiles`: text and pin bounds, duplicate rejection, untrusted identity stripping and avatar validation.
- `npm run test:profiles:db`: an isolated temporary schema verifies constraints, ordering, migration reruns, rollback, stash independence and account deletion cascades.
- Browser verification with a disposable identity: avatar upload/preview, invalid-image rejection, display-name and multiline bio persistence, safe literal markup rendering, four-pin limit, reordering, reload and public display, avatar/bio/pin removal, and anonymous public access. The temporary account and upload fixture were removed afterwards.

Username changes, private profiles, and arbitrary profile HTML/CSS remain outside this slice. Account verification, recovery, and deletion are now implemented separately; see [accounts.md](accounts.md).
