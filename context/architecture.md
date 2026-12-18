# Technical direction

## Current repository

Current stack: Next.js App Router, React, TypeScript, Tailwind, Better Auth, Drizzle, and PostgreSQL via node-postgres. MangaBaka now supplies metadata through `lib/catalog`; `manga` uses stable internal IDs with provider mappings. Legacy AniList-based library rows keep their original internal IDs. manga_entry links a user to a manga, with status, favorite, and an unused nullable rating column. Removing a stash entry currently deletes that row.

The profile dashboard and public profiles now use persistent customization, real ratings and library summaries. Profile editing uses a separate user_profile record and independent profile_pin rows. See [profiles.md](profiles.md) for implemented behavior and storage. Account security and visibility settings are separate future work.

## Application shape

Keep a single application and relational database. Use server-side authorization and validation for all writes. No microservices, search cluster, message broker, or separate chat service for MVP. Add infrastructure when concrete requirements or measurements justify it.

## Rating model — implemented

Five-star UI with half-star increments is confirmed and implemented. See [ratings.md](ratings.md) for operations and validation. The legacy manga_entry.rating column is no longer read or written by the application; it is retained for rollback, with a one-time backfill into manga_rating.

- manga_rating: user_id, manga_id, integer score, created_at, updated_at. Composite primary key (user_id, manga_id); foreign keys to user and manga; database score-range constraint.
- manga_rating_stats: manga_id primary key, rating_sum, rating_count. Use sufficiently wide integer totals. Add ten score bucket counts if the proposed scale is accepted, so distributions do not need full rating scans.
- Store no mutable rating array on user or manga records. Retire the unused manga_entry.rating field through a migration that preserves any existing values.
- Use indexed, paginated joins for user rating shelves. Choose an index such as (user_id, updated_at, manga_id) to match the implemented cursor order. Add manga-oriented indexes for actual access patterns; the user-first primary key does not replace them.
- Written reviews have independent UUIDs and one active review per user/manga. They use a typed record in the shared moderated text store, separate from rating rows and ordinary comment threads; see [reviews.md](reviews.md). Reviews are optional and do not store a second score.

## Aggregation and consistency

Maintain aggregates using a database trigger in the rating write transaction. Inserts add score/count/bucket; edits apply the old-to-new delta; deletions subtract them. This must cover user deletion cascades and direct database writes too. Avoid application-side read/modify/write arithmetic.

Atomic increments and upserts prevent lost aggregate updates. The rating row and aggregate row must commit together. Ratings are the source of truth; totals must be rebuildable. Define and test initialization, backfill, cascade deletion, no-op updates, retries, and concurrent writes before release. Keep manga_id/user_id immutable on a rating or explicitly support transfers in the trigger.

Mean = sum / count with numeric division; zero count means no score. Provider scores are separate data. Do not silently blend them to fill a sparse community.

A popular manga aggregate row can become a write hotspot. Start with transactional updates; move to bucketed counters or asynchronous aggregation only after measuring contention and choosing an acceptable freshness delay. Reads can cache public aggregates, while a user's rating remains personalized.

## Catalog boundary — MVP decision

Owner authorized prioritizing a noncommercial MVP. MangaBaka is selected and integrated under the common provider contract. Paid licensing is not a current development gate. See [catalog-provider.md](catalog-provider.md) for current behavior and ID rules. The following AniList findings explain the replacement and remain historical context.

The current provider is not yet established as suitable for this product. AniList's published terms prohibit competing non-complementary anime/manga list or tracker services, including use of media data, and restrict mass collection. Commercial usage also has separate conditions. The revenue allowance is not permission to ignore the competing-service restriction.

Source checked 2026-12-15: https://docs.anilist.co/guide/terms-of-use

Before public launch, obtain explicit applicable permission or select a source whose terms support the product. Confirm metadata and image rights, allowed caching, attribution, and commercial use. Do not bulk import as a workaround.

Implemented boundary: internal manga identity plus provider mappings with unique (provider, external_id), including an additive migration for legacy rows. This keeps library references stable as providers change. Ratings will use internal IDs.

## Safety and operations

Keep secrets server-side; no environment values in documentation. Validate external URLs and user content. Set input limits and write limits; log operational failures without sensitive account data. Maintain database backups and a migration workflow. Public text features require moderation capability at their launch, not as a subsequent polish task.
