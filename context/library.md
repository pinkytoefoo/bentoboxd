# Saved manga library

Implemented at `/library`, linked from the signed-in profile menu and the private profile's recent-bookmarks section. This is the full management view for a reader's saved manga. Existing public profile shelves retain their existing behavior; this change does not introduce library-visibility settings.

## Behavior

- All saved manga, or Reading, Completed, Planned, and Dropped filters, with live counts. Changing a filter starts on page one. Filters and page numbers live in the URL for reload/navigation.
- Twenty-four entries per page with Previous/Next navigation and the current range/page count. Sort is most recently updated first, with internal manga ID descending as the tie-breaker. Invalid query values fall back safely; pages beyond the last available page redirect to the valid final page. Empty libraries and empty filters have separate states.
- Inline status selection saves to the server, disables controls while pending, and refreshes counts and entries. A changed entry can move out of the active filter. Selecting the existing status does not bump recency.
- Removal asks for inline confirmation. It removes only the saved entry. Independent ratings and pinned favorites remain. Removing the only item on the last filtered page redirects to the preceding valid page; an empty result returns to page one.
- Library reads and mutations use cached internal manga titles/covers and IDs without a catalog-provider request. Manga-page save/removal actions invalidate the library; library mutations invalidate private/public profiles and manga pages. Covers have the existing placeholder fallback.

## Authorization and queries

`/library` reads only the authenticated account's entries. Signed-out visitors go to sign-in and return to the library afterward. Server actions independently check the session and suspension state, validate a bounded internal manga ID and known status, and derive account identity from the session. Updating an entry that is absent from the caller's library returns a refresh/retry message. Removal is idempotent. Neither action can alter another account's saved entry or create one implicitly.

One read-only repeatable-read transaction computes grouped status counts and fetches a bounded page, keeping counts and clamping consistent for that response. Offset pagination is appropriate for a personal MVP library; large libraries can move to cursors if measured usage warrants it. Per-account recent-order and per-status recent-order indexes support the reads. Each library mutation is transactional and limited to 60 attempts per account per minute; failed saves retain the server's existing status and show an inline error.

## Operations and validation

Run `npm run db:migrate:library` on each deployment database. It adds the two pagination indexes and `library_write_limit`; it is additive and repeatable and has been applied to development. User deletion cascades the new limit record.

- `npm run test:library`: query parameters, links, sign-in return path, ID/status validation, and rejection of client-supplied identity.
- `npm run test:library:db`: isolated-schema tests execute the real query/mutation services, covering all filters/counts, timestamp ties across pages, ownership/isolation, out-of-range and empty-page handling, final-page removal, status movement/recency, no-op saves, rate limits, and rating/favorite independence.
- Browser testing used two disposable accounts and 52 synthetic cached titles. Verified sign-in protection/return, status counts, full pagination without duplicates, filtered final-page removal and redirect, status changes across filters, reload persistence, empty status/library states, profile/navigation links, rating/favorite preservation, and real manga-page save/change/removal synchronization. Test accounts and synthetic metadata are cleaned up afterward.

To reproduce browser data: create a disposable reader with `node scripts/rating-browser-fixture.mjs`, then run `node scripts/rating-browser-fixture.mjs --library`. `--secondary` creates an empty comparison account. Clean secondary first using `--secondary --cleanup`, then primary using `--cleanup`. The helper records created manga IDs and cleans only those synthetic titles after deleting the fixture account.
