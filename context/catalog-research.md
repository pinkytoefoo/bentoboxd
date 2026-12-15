# Catalog provider research

Research date: 2026-12-15. Historical comparison; the subsequent owner decision prioritizes a noncommercial MVP using MangaBaka. See [catalog-provider.md](catalog-provider.md) for the implementation. No provider was contacted or paid. Missing published permission means unverified, not automatically prohibited.

## Recommendation

Evaluate MangaBaka's commercially licensed original/normalized data first and MangaUpdates second. Ask both about this exact competing, affiliate-funded rating service, persistent normalized storage, descriptions, and covers. Keep official MAL as a separate partnership inquiry. Kitsu is technically plausible but commercial data rights and numerical limits remain unverified.

MangaBaka has the clearest commercial offer located in this research. Its license explicitly excludes third-party data from that grant. Resolve field-level and image provenance before choosing it. MangaUpdates has an accessible first-party API policy with attribution/caching requirements, but it is not an explicit comprehensive commercial database/image license.

## Candidate findings

| Source | Metadata / covers | Cost and limits found | Suitability |
| --- | --- | --- | --- |
| MangaBaka | Normalized series catalog, titles, credits, tags, relationships, external sources, images; downloadable catalog | Commercial Community tier up to $25k monthly revenue: pay what you want; suggested contributions $5/$15/$45 monthly and about 2% of revenue. Search 30/min; default 180/min per client IP, burst 5; CDN hits do not count. Dumps are the intended bulk mechanism. | First licensing conversation. Own data can be licensed commercially; third-party fields require separate permission. Verify covers specifically. |
| MangaUpdates | Series/author search and detail, categories, releases, ratings and images | No API price or numeric quota verified. Published policy requires credit, reasonable request spacing and caching. | Strong second conversation. Policy has no explicit noncommercial-only restriction, but permanent commercial aggregation and image rights are not expressly resolved. |
| Official MyAnimeList | Manga catalog API candidate; exact current fields, agreement and quotas not independently verified here | Official documentation/agreement could not be retrieved through research tooling. Do not assume free/unlimited or commercial approval. | Contact MAL directly. Keep separate from Jikan: access through a scraper is not an official license. |
| Jikan | Unofficial MAL scraper/parser; image links and metadata do not confer underlying content rights | Maintainer announced hosted public API discontinuation effective October 1, 2026. Self-hosting has infrastructure/maintenance cost. | Not the default hosted MVP dependency. The MIT software license is not a MAL data/image license. |
| Kitsu | JSON:API manga catalog with titles, synopsis, poster/cover image fields and relationships | Public GET endpoints mostly unauthenticated; legacy docs default 10/page, generally maximum 20. No current numeric request quota, commercial data grant, or commercial price verified. | Possible fallback after clarification. Apache-licensed software does not establish permission to commercially reuse the hosted dataset. |
| Kuroiru | About page describes an anime-focused cross-site aggregator, with anime/manga references and community contributions | No public commercial data API terms, price or quota verified. Site identifies itself as a noncommercial hobby project. | Useful product reference; not a verified manga API supplier. |
| Kenmei | Cross-site manga tracker | Terms restrict competing/revenue-generating reuse and systematic database collection without written permission. No licensed public catalog API verified. | Exclude from default integration shortlist; partnership would need explicit permission. |
| Anime-Planet | Manga discovery/catalog site | Site access blocked by robots in research tooling. No first-party public catalog API agreement, price or limits verified. | Unverified partnership candidate, not a ready integration. |
| ComicK | Manga catalog/site; inspected series page includes titles, credits, genres, cover and source-attributed synopsis | No first-party commercial reuse license, published catalog API quota or price verified. | Do not build around internal endpoints. Content provenance remains relevant even when the site credits another source. |
| Atsumaru | Manga site and community product reference | No first-party public commercial catalog API license, price or limits verified. | Design reference, not an established licensed supplier. |

These metadata descriptions are capability observations, not coverage/accuracy benchmarks. Image availability is not a commercial image rights grant. Unknown cost does not mean zero.

## Additional sources

- **Wikidata:** structured data is CC0, allowing commercial reuse and local storage. Good supplement for identifiers/basic facts; manga completeness must be measured, and cover rights are separate. Free access and dumps; API limits depend on interface. Current SPARQL docs list approximately 4 queries/sec and 240/min for anonymous clients, subject to change. Do not use expensive SPARQL queries as the live page backend.
- **Open Library:** useful edition/ISBN/publisher supplement; its licensing statement disclaims new rights and acknowledges possible existing rights. API is free, 1 request/sec unidentified or 3/sec identified. It explicitly discourages use as high-traffic commercial infrastructure; use published dumps for bulk. Covers guidance favors direct image URLs, no API crawling; ISBN-style cover access is limited to 100 requests/IP per 5 minutes (CoverID/OLID exempt from that specific limit). Volume/edition records need manual or rule-based grouping into manga series.
- **Google Books:** useful volume/ISBN lookup and thumbnails, not a series-native manga backbone. API keys identify public requests. Books-specific terms prohibit charging users for the application absent separate permission. Affiliate funding is not itself a paid user fee, but the general API terms and storage/image restrictions still require review. No current universal numeric quota or price verified here.
- **Tenrai:** hosted MAL-derived alternative discovered during research. FAQ says free public access and commercial API use, but explicitly declines to speak for underlying data rights. It does not resolve the MAL licensing question. Not selected.
- **Publisher/retailer partnerships:** request authorized product feeds, metadata, covers, ISBNs and official destinations. Potentially useful for the affiliate model, but rights, fees, availability and retention rules are program-specific; none verified or contracted here.

## Multi-source catalog direction

**Confirmed long-term intent:** combine permitted sources into an internally normalized catalog after MVP.

Build only the seam now: stable internal manga ID, provider/external-ID mapping, metadata adapter, provenance and permission records. Ratings must reference internal IDs. Avoid calling several upstream APIs on every page request.

Later model series → volumes → editions (ISBN/language/publisher), with descriptions and cover assets carrying their own origin and usage terms. Use one primary source, enrich specific gaps, retain local editorial overrides, and queue uncertain matches for manual review. Title similarity alone must not merge works. Preserve redirects on merges and decide how duplicate same-user ratings are handled before moving them.

Separate upstream payload retention from canonical storage; only retain payloads where permitted. Record provider, fetched time, field/asset origin, license or permission reference, allowed caching, attribution, and expiry/removal obligations. Keep export rights distinct from internal-use rights.

A local database improves speed only when storage is allowed. It does not transform restricted third-party data into owned data. For MVP, prefer permitted on-demand caching and a curated useful catalog slice over building a full ingestion platform.

## Next actions

1. Request MangaBaka clarification: which top-level metadata and images are covered by the commercial grant; whether derived/normalized fields retain upstream obligations; competing app use; local indexing/retention; commercial agreement activation and termination behavior.
2. Request equivalent permission and expected quotas from MangaUpdates, including descriptions and image display/proxying/rehosting. Ask for a licensed export if bulk use is planned later.
3. Ask MAL about official catalog access for a competing affiliate-funded product, current authentication, commercial fees/quotas and permanent storage. Do not assume an intermediary removes the need.
4. With a suitable permission path, compare roughly 50 representative series across Japanese manga, manhwa/manhua, one-shots, obscure titles, alternate names and ongoing works. Measure search matches, required-field coverage, covers, duplicates, update freshness and response latency.
5. Select one primary source; record the agreement and supported fields; then implement internal identity migration and the ratings slice. No communications have been sent.

## Primary references

- MangaBaka data license: https://mangabaka.org/about/data-license
- MangaBaka commercial pricing: https://mangabaka.org/about/pricing
- MangaBaka limits: https://mangabaka.org/developers/concepts/rate-limits-and-caching
- MangaBaka dumps: https://mangabaka.org/developers/dumps
- MangaUpdates API/policy: https://mangaupdates.apidocumentation.com/
- MAL agreement (not retrieved): https://myanimelist.net/static/apiagreement.html
- MAL docs (not retrieved): https://myanimelist.net/apiconfig/references/api/v2
- Jikan discontinuation, maintainer announcement: https://github.com/jikan-me/jikan-rest/issues/613
- Kitsu API docs: https://hummingbird-me.github.io/api-docs/
- Kitsu software license: https://github.com/hummingbird-me/kitsu-tools
- Kuroiru about: https://kuroiru.co/p/about.html
- Kenmei terms: https://www.kenmei.co/terms
- Anime-Planet: https://www.anime-planet.com/
- ComicK: https://comick.dev/ and https://comick.dev/comic/siganje-bubu
- Atsumaru: https://atsu.moe/
- Wikidata licensing: https://www.wikidata.org/wiki/Wikidata:Licensing
- Wikidata query limits: https://www.wikidata.org/wiki/Wikidata:SPARQL_query_service/API
- Open Library licensing: https://openlibrary.org/developers/licensing
- Open Library API use/limits: https://openlibrary.org/developers/api
- Open Library covers: https://openlibrary.org/dev/docs/api/covers
- Google Books terms: https://developers.google.com/books/terms
- Google Books API: https://developers.google.com/books/docs/v1/using
- Tenrai FAQ: https://api.tenrai.org/faq
