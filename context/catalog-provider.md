# MVP catalog implementation

## Decision

Confirmed by owner: prioritize a noncommercial MVP now; commercial licensing is not a prerequisite to this implementation. Affiliate monetization follows a working product and users. Do not purchase a plan or add a licensing approval flow during MVP development.

Selected primary source: MangaBaka stable v1 API. One provider is sufficient for MVP because it already aggregates multiple manga catalogs. Future APIs must implement `MangaProvider` and map their responses to `CatalogManga` / `CatalogPage` in `lib/catalog/contract.ts`.

## Behavior

- Home popular/trending shelves, paginated title search, details and stash metadata use `lib/catalog`.
- Public references are provider-qualified, currently `mangabaka-123`. These are not internal database primary keys.
- `manga.id` is generated internally. `manga_source(provider, external_id)` maps external identities to it. Existing rows are backfilled as AniList mappings without changing their IDs or stash references.
- Numeric `/manga/123` library links refer to internal database IDs. Their legacy AniList mapping is resolved through MangaBaka, without calling AniList directly. Newly linked records prefer their MangaBaka mapping.
- Saving a work reuses an existing internal row when MangaBaka supplies its legacy AniList ID. Conflicting mappings fail rather than silently merging two records. Provider merging of multiple existing local records still needs a later reconciliation workflow.
- MangaBaka response shape is validated with Zod. Counts accept numbers or numeric strings; scores normalize 0–100 to 0–10. Null scores stay absent. Scores are labeled as external aggregates, not bentoboxd community scores.
- Prefer current title arrays and templated covers; provide local fallback art. Descriptions render as text, not untrusted HTML. Tags with unknown or positive spoiler flags are omitted.
- MVP discovery includes manga, manhwa, manhua, and OEL; excludes novel-only and explicit-content records. Apply the same eligibility check to detail lookup.
- Requests have a timeout and five-minute Next fetch caching. HTTP 404 means not found; rate limits/outages render a retry state rather than an empty successful catalog. Search submits on Enter rather than sending upstream traffic on each keystroke.
- Attribution appears on catalog pages. Image fetching uses explicit MangaBaka host allowlists.

## Database upgrade

`npm run db:migrate:catalog` applies the additive transaction using `.env` credentials. It adds identity generation and provider mappings; no manga, user, or stash rows are deleted. Applied successfully to the configured development database during implementation. Deployments using another database must run it there too. Do not run `db:push` against an existing legacy database as a substitute for the backfill script.

## Validation and remaining work

Provider tests cover normalization, numeric-string counts, score scaling, fallback artwork, unsafe artwork URLs, spoilers, eligibility filtering, merge resolution, not-found responses, invalid IDs and outages. Live search records were also parsed through the actual adapter schema.

This completes the provider foundation, not the full product MVP. Persistent ratings, profile customization, moderation and monetization remain separate delivery slices. A later ingestion system can enrich specific fields and add edition/ISBN data without changing the page-facing contract. No bulk catalog import or paid service was added.

References: https://mangabaka.org/api.json and https://mangabaka.org/developers
