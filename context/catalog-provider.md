# MVP catalog implementation

## Decision

Confirmed by owner: prioritize a noncommercial MVP now; commercial licensing is not a prerequisite to this implementation. Affiliate monetization follows a working product and users. Do not purchase a plan or add a licensing approval flow during MVP development.

Current selected source: AniList. Its GraphQL API is the default source for catalog metadata, external aggregate scores, covers, and banners. The previous MangaBaka selection is superseded; stored MangaBaka source IDs remain only to resolve existing local records. Future APIs must implement `MangaProvider` and map their responses to `CatalogManga` / `CatalogPage` in `lib/catalog/contract.ts`.

This is a product decision, not a resolution of AniList's terms. The published terms raise a competing-tracker restriction; verify applicable permission and data/image rights before public launch. See [catalog research](catalog-research.md).

## Behavior

- Home popular/trending shelves, paginated title search, details and stash metadata use AniList through `lib/catalog`.
- Browse includes a compact GET form for Popular/Trending, one genre, publication status, and an optional title query. Apply resets pagination to page 1; next/previous links retain all applied choices. Clear filters removes the query, genre, and status while preserving the selected ranking. Choices live in shareable URLs and invalid/repeated filter values fall back to no filter. Genre/status filtering is performed upstream before pagination through the provider-neutral query contract, rather than filtering only the current page. Title searches retain relevance ordering and explain that in the UI.
- Popular and Trending use AniList's popularity and trending rankings; title queries use relevance. These are AniList's rankings, not bentoboxd community activity or an all-time sales chart.
- Home shelves take a preview of the same 24-item first-page requests used by “View all,” sharing normalized cache entries instead of refreshing separate page-size rankings independently. Search forms preserve the browse sort when a query is submitted or cleared, and whitespace-only queries retain the discovery ranking.
- New public references are provider-qualified as `anilist-123`. These are not internal database primary keys. Existing `mangabaka-123` links resolve only through a stored AniList cross-reference; a MangaBaka ID is never treated as an AniList ID and MangaBaka data is not a catalog fallback.
- `manga.id` is generated internally. `manga_source(provider, external_id)` maps external identities to it. Existing internal IDs, ratings, and stash references remain unchanged.
- Numeric `/manga/123` library links refer to internal database IDs and load the stored AniList mapping. A legacy row without an AniList mapping does not fetch catalog data from MangaBaka.
- Saving a work reuses an existing internal row when AniList identifies it. Conflicting mappings fail rather than silently merging two records. Provider merging of multiple existing local records still needs a later reconciliation workflow.
- AniList response shape is validated with Zod. Scores normalize from 0–100 to 0–10; null scores stay absent. External scores are labeled separately from bentoboxd's locally stored ratings and community averages.
- Prefer current title arrays and templated covers; provide local fallback art. Descriptions render as text, not untrusted HTML. Tags with unknown or positive spoiler flags are omitted.
- Discovery includes AniList manga and one-shots; excludes novel-only and explicit-content records. Apply the same eligibility check to detail lookup.
- Requests have a timeout. Search caches compact, validated results for five minutes using the canonical provider query as its key. Detail lookups are fetched without a persistent upstream response cache. HTTP 404 means not found; rate limits/outages render a retry state rather than an empty successful catalog. Search submits on Enter rather than sending upstream traffic on each keystroke.
- Attribution appears on catalog pages. Image fetching uses an explicit AniList host allowlist. The detail banner is a low-contrast background behind the page content.

## Database upgrade

`npm run db:migrate:catalog` applies the additive transaction using `.env` credentials. It adds identity generation and provider mappings; no manga, user, or stash rows are deleted. Applied successfully to the configured development database during implementation. Deployments using another database must run it there too. Do not run `db:push` against an existing legacy database as a substitute for the backfill script.

## Validation and remaining work

Provider tests cover AniList normalization, score scaling, fallback artwork, unsafe artwork URLs, spoilers, eligibility filtering, not-found responses, invalid IDs and outages. Reference handling must preserve the provider identity and resolve legacy MangaBaka links only when a stored AniList mapping exists.

This completes the provider foundation, not the full product MVP. Persistent ratings, profile customization, moderation and monetization remain separate delivery slices. A later ingestion system can enrich specific fields and add edition/ISBN data without changing the page-facing contract. No bulk catalog import or paid service was added.

Reference: https://docs.anilist.co/
