# Written reviews

Implemented: one active written review per account and manga, optional independently of a rating or bookmark. Plain text, up to 3,000 characters; owner editing/deletion; whole-review spoiler concealment; signed-in reporting. Manga pages show reviews before comments, with a separate own-review panel. Public profiles and `/profile` show the author's reviews with manga links and current five-star ratings when present. Deleting a review preserves the rating; changing/removing a rating updates its display alongside the review.

## Storage and safety

Reviews are independent UUID records in the existing moderated text store (`manga_comment.kind = 'review'`). Ordinary comments default to `kind = 'comment'`. The shared store reuses report snapshots, flag history, account deletion cleanup, limits, suspension enforcement, ownership checks, and transactional Obscenity/duplicate/excessive-link checks; it does not duplicate scores or aggregates. Comment queries explicitly exclude reviews. The database enforces immutable identity/kind, no replies to reviews, and one active review per author/manga through a partial unique index. Deleted/moderated reviews disappear from all public shelves; private report/flag evidence is retained under the existing moderation policy.

Reviews use descending timestamp/UUID cursors, ten per page, on both manga pages and profiles. The current cursor lives in the URL (`reviewAfter`, `reviewId`), so editing, reporting, deleting, and refreshing retain the selected page. Next reviews and Newest reviews links retain unrelated query parameters. Deleting the last item on a later page shows an empty-page message with a link back to newest reviews. A separate bounded ownership lookup ensures an older own review remains editable even when it is outside the first public page. Spoiler bodies are omitted from initial HTML and page payloads, including for the owner; explicit reveal and ownership-checked editing fetch the current text. Text renders escaped. All writes derive ownership from a live server session and share the existing persistent per-account comment limits.

Reports and automatic flags appear in the existing admin queues with a Review label, review-section links, removal/dismissal, suspension controls, and audit history. No AI calls or automatic content deletion were added.

## Operations

Run `npm run db:migrate:reviews` after ratings, profiles, comments, moderation, and comment flags on each database. This is an additive, repeatable migration and was applied to the development database. Run this migration last when replaying comment migrations, since it extends the shared identity/reply guard. Drizzle schema push alone does not install that guard. The existing account cleanup trigger removes review text on account deletion.

`npm run test:reviews:db` tests the real write/query/moderation services in a disposable schema: retries, simultaneous uniqueness, ownership, spoiler redaction, profile queries, rating independence, reports preserving pre-edit text, local flags, moderation removal/resolution, deletion/reposting, tied-timestamp pagination, and account cleanup. Existing comment/flag/moderation tests remain applicable.

Browser checks with two disposable accounts covered publish/edit/delete, spoiler reveal and hiding after edit/reload, public/private profiles, current star rating display, owner-only controls, report persistence, anonymous viewing, review/comment separation, replacement after deletion, and preservation of the rating. Profile pagination loaded all 12 fixture reviews without duplicates. Both accounts and their test data were removed afterward. The local database lacked rating aggregate triggers during testing; the existing repeatable ratings migration restored them and rebuilt totals, verified in the browser at 3.50 / 5 for one test vote.

Review database tests, existing comment/flag/moderation database tests, comment/text-check unit tests, TypeScript, targeted ESLint, and the production build passed. The build also exposed an existing catalog issue: a popular search response exceeds Next's 2 MB fetch-cache entry limit, so that raw response is not cached. This does not block reviews and remains catalog follow-up work.

## Follow-up browser verification

The previous append-only list reset to its first ten rows whenever a mutation refreshed server props, hiding edits/reports/deletions made on later pages. Replaced it with URL-backed cursor pages and removed the unused client-pagination action. `npm run test:reviews` covers cursor validation and links retaining independent profile query parameters.

Retested with disposable readers and pagination records: editing on a second public profile page; spoiler marking/removal, reveal/hide, edit cancellation and reload concealment; deletion cancellation and final-page recovery; persistent reports from a second account on later profile/manga pages; anonymous manga/profile views without owner controls; an own manga review older than the public first page without duplication; private profile pages; rejected stale-session edits retaining the draft; current score updates and review/rating deletion independence. Shared error copy now applies to both comments and reviews. `--review-readers` in the browser fixture seeds eleven temporary manga reviewers and records their IDs for cleanup alongside the main fixture.
