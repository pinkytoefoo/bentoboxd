# MVP catalog implementation

## Decision

Confirmed by owner: prioritize a noncommercial MVP now; commercial licensing is not a prerequisite to this implementation. Affiliate monetization follows a working product and users. Do not purchase a plan or add a licensing approval flow during MVP development.

Selected primary source: MangaBaka stable v1 API. One provider is sufficient for MVP because it already aggregates multiple manga catalogs. Future APIs must implement `MangaProvider` and map their responses to `CatalogManga` / `CatalogPage` in `lib/catalog/contract.ts`.

## Behavior

- Home popular/trending shelves, paginated title search, details and stash metadata use `lib/catalog`.
- Browse includes a compact GET form for Popular/Trending, one genre, publication status, and an optional title query. Apply resets pagination to page 1; next/previous links retain all applied choices. Clear filters removes the query, genre, and status while preserving the selected ranking. Choices live in shareable URLs and invalid/repeated filter values fall back to no filter. Genre/status filtering is performed upstream before pagination through the provider-neutral query contract, rather than filtering only the current page. Title searches retain relevance ordering and explain that in the UI.
- Popular discovery uses `popularity_asc`: MangaBaka exposes an ordinal popularity rank (1 is most popular), not a readership count to sort descending. This applies to the main shelf/hero and paginated Popular results. Trending uses the separate 30-day ranking; title queries use relevance. These are provider rankings across the eligible manga/manhwa/manhua/OEL catalog, not bentoboxd community activity or an all-time sales chart. A regression test covers the sort mapping.
- Trending uses `trending_30d`, described by MangaBaka as rising fastest over the past 30 days. The UI labels this monthly movement; newer or less-known works can appear above established favorites. Home shelves take a preview of the same 24-item first-page requests used by “View all,” sharing normalized cache entries instead of refreshing separate page-size rankings independently. Search forms preserve the browse sort when a query is submitted or cleared, and whitespace-only queries retain the discovery ranking.
- Public references are provider-qualified, currently `mangabaka-123`. These are not internal database primary keys.
- `manga.id` is generated internally. `manga_source(provider, external_id)` maps external identities to it. Existing rows are backfilled as AniList mappings without changing their IDs or stash references.
- Numeric `/manga/123` library links refer to internal database IDs. Their legacy AniList mapping is resolved through MangaBaka, without calling AniList directly. Newly linked records prefer their MangaBaka mapping.
- Saving a work reuses an existing internal row when MangaBaka supplies its legacy AniList ID. Conflicting mappings fail rather than silently merging two records. Provider merging of multiple existing local records still needs a later reconciliation workflow.
- MangaBaka response shape is validated with Zod. Counts accept numbers or numeric strings; scores normalize 0–100 to 0–10. Null scores stay absent. Scores are labeled as external aggregates, not bentoboxd community scores.
- Prefer current title arrays and templated covers; provide local fallback art. Descriptions render as text, not untrusted HTML. Tags with unknown or positive spoiler flags are omitted.
- MVP discovery includes manga, manhwa, manhua, and OEL; excludes novel-only and explicit-content records. Apply the same eligibility check to detail lookup.
- Requests have a timeout. Search caches compact, validated results for five minutes using the canonical provider query as its key. Detail and source lookups retain five-minute fetch caching. HTTP 404 means not found; rate limits/outages render a retry state rather than an empty successful catalog. Search submits on Enter rather than sending upstream traffic on each keystroke.
- Attribution appears on catalog pages. Image fetching uses explicit MangaBaka host allowlists.

## Database upgrade

`npm run db:migrate:catalog` applies the additive transaction using `.env` credentials. It adds identity generation and provider mappings; no manga, user, or stash rows are deleted. Applied successfully to the configured development database during implementation. Deployments using another database must run it there too. Do not run `db:push` against an existing legacy database as a substitute for the backfill script.

## Validation and remaining work

Provider tests cover normalization, numeric-string counts, score scaling, fallback artwork, unsafe artwork URLs, spoilers, eligibility filtering, merge resolution, not-found responses, invalid IDs and outages. Live search records were also parsed through the actual adapter schema.

Popular and Trending were checked against live API results and tested in the browser: matching homepage previews and first browse pages, 24-item pagination forward/back with no overlap between the first two pages, search and query clearing preserving the sort, detail links, and loaded homepage covers. Catalog tests, TypeScript, and targeted ESLint checks pass.

Browse filtering was also tested in the browser: Action + Completed in Popular and Trending, forward/back pagination retaining filters with no overlapping titles, ranking changes resetting to page 1, Adventure + Releasing with a title query, empty results without a next-page link, Clear filters, reload persistence, and the compact desktop layout. Provider regression tests cover filter validation and serialization alongside both rankings and title queries.

This completes the provider foundation, not the full product MVP. Persistent ratings, profile customization, moderation and monetization remain separate delivery slices. A later ingestion system can enrich specific fields and add edition/ISBN data without changing the page-facing contract. No bulk catalog import or paid service was added.

References: https://mangabaka.org/api.json and https://mangabaka.org/developers
