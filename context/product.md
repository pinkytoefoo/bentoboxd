# Product direction

## Purpose

**Confirmed:** bentoboxd is a manga rating and community platform inspired by Letterboxd and PassportDex. The initial MVP centers on custom profiles and a complete rating system. Later releases add manga-page comments, followed potentially by channels for community discussion. Affiliate links on manga pages are the intended revenue source.

**Recommended positioning:** a place to record your manga taste, discover what to read next, and find legitimate places to read or buy it.

The core loop is: find a manga → save or rate it → build a personal profile → discover another manga through other readers. A profile should provide value even before a large community exists.

## Audience and differentiation

Start with manga readers who want a shareable record of their taste and a simple way to find recommendations. Broader audience targeting is a hypothesis to validate with early users.

Focus on expressive, restrained profiles and manga-specific context: ratings can change during serialization, series can be dropped, and official availability varies by language and region. Avoid competing on catalog size or quantity of social features alone.

## Scope

**MVP:** accounts, custom public profiles, private account settings, manga discovery/detail pages, reading status and favorites, independent ratings, local community averages and distributions, and a small set of curated official destinations where available.

**Current expansion:** manga comments and replies with spoiler controls and admin moderation have been implemented at the owner's request. Written reviews are available on manga pages and profiles. Shareable curated lists remain a future option. Reviews explain ratings; comments support conversation. Keep those concepts distinct.

**Deferred:** real-time channels, private messages, user-created servers, voice/video, presence, gamification, premium subscriptions, and algorithmic feeds. Channels are a possible later product, not an obligation.

## Visual direction

**Confirmed:** The Reading Room is the approved art direction. Use Bricolage Grotesque for display titles, DM Sans for reading and controls, a monochrome palette, and compositions that give unobstructed covers the most visual weight. Begin with the manga detail page as the pilot. Group the reader’s Library and rating actions near the title, keep the community score and sample size visible, and make the rating distribution available on demand.

**Confirmed:** minimal, satisfying UI guided by the supplied profile reference. The site should feel like a reader’s collection. Use a compact featured manga above trending and popular shelves, with unobstructed covers and five-star community averages where available. Label external scores separately. Use a black-and-white interface with color reserved for manga covers and avatars. Use lowercase interface text and a sans serif typeface. Preserve the original casing of titles, names, and reader-written text. Use Library consistently for saved manga. Let spacing group content. Avoid decorative lines, pills, filler labels, tiny secondary text and ornamental arrows.

**Recommended:** profile customization means avatar, display name, short bio, and pinned favorites initially. Defer arbitrary HTML/CSS, elaborate badges, and large cosmetic systems. Core navigation and controls must work on mobile, with keyboard access and clear focus states.

## Revenue and trust

Affiliate revenue is a hypothesis, not a demonstrated business model. Measure outbound interest before investing in elaborate store integrations. An outbound click is not a purchase or confirmed revenue.

Use a useful “Read / buy officially” section with language, region, and format when known. Distinguish series links from volume-specific listings. Keep non-affiliate official options when useful. Do not let commission influence community scores or silently determine recommendations.

Add a nearby plain disclosure, for example: “We may earn a commission from purchases through these links.” Confirm wording and placement against the actual affiliate programs and applicable requirements before launch. FTC guidance emphasizes clear, conspicuous disclosure of material connections: https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking

No manga chapter hosting, scan uploads, or unofficial reading destinations. Metadata, cover images, descriptions, and user uploads still need an appropriate rights basis; linking to official shops alone does not resolve those dependencies.

## Early success signals

Track activation (new accounts that save or rate a manga), repeat use, profile sharing, rating coverage across the catalog, and official-link clicks. Define exact event names and measurement windows before instrumenting. Set targets after observing a small pilot rather than inventing scale assumptions.
