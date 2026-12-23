import { signInHref } from "@/lib/auth/paths";
import { CATALOG_STATUSES } from "@/lib/catalog/filters";
import Image from "next/image";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { and, eq } from "drizzle-orm";
import { resolveMangaPage, findLibraryManga } from "@/lib/catalog/library";
import { auth } from "@/lib/auth/auth";
import { db } from "@/drizzle/db";
import { mangaEntry } from "@/drizzle/schemas/manga";
import { StashButton } from "./_components/stash-button";
import { RatingControls } from "./_components/rating-controls";
import { CommunityRating } from "@/components/community-rating";
import { getCommunityRating, getMyRating } from "@/lib/ratings/queries";
import { Comments } from "./_components/comments";
import { getComments } from "@/lib/comments/queries";
import { getReviews } from "@/lib/reviews/queries";
import { Reviews } from "@/components/reviews";
import { reviewCursor, type ReviewParams } from "@/lib/reviews/pagination";

type MangaPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<ReviewParams>;
};

export default async function MangaPage({
  params,
  searchParams,
}: MangaPageProps) {
  const { id } = await params;
  const cursor = reviewCursor(await searchParams);
  if (!/^(?:mangabaka-)?[1-9]\d*$/.test(id)) {
    notFound();
  }

  const manga = await resolveMangaPage(id);

  if (!manga) {
    notFound();
  }

  const [synopsis, ...otherDescriptions] = (manga.description ?? "")
    .split(/^\s*---+\s*$/m)
    .map((part) => part.trim().replace(/^\*Source: (.+)\*$/gm, "Source: $1"))
    .filter(Boolean);
  const mangaPath = "/manga/" + id;
  const genres = manga.genres ?? [];
  const tags = (manga.tags ?? []).filter(
    (tag) => !tag.isGeneralSpoiler && !tag.isMediaSpoiler
  );

  const session = await auth.api.getSession({ headers: await headers() });
  const mangaId = await findLibraryManga(manga);
  const [community, myRating, comments, reviews, ownReviews] =
    await Promise.all([
      getCommunityRating(mangaId),
      session ? getMyRating(session.user.id, mangaId) : Promise.resolve(null),
      getComments(mangaId, session?.user.id ?? null),
      mangaId === null
        ? { items: [], next: null }
        : getReviews({ mangaId }, session?.user.id ?? null, cursor),
      mangaId === null || !session
        ? { items: [], next: null }
        : getReviews({ mangaId }, session.user.id, null, true),
    ]);

  const [myEntry] =
    session && mangaId !== null
      ? await db
          .select({ status: mangaEntry.status })
          .from(mangaEntry)
          .where(
            and(
              eq(mangaEntry.userId, session.user.id),
              eq(mangaEntry.mangaId, mangaId)
            )
          )
          .limit(1)
      : [];

  return (
    <main className="wrap grid grid-cols-[6rem_minmax(0,1fr)] items-start gap-x-4 gap-y-6 pt-6 pb-16 min-[400px]:grid-cols-[7rem_minmax(0,1fr)] sm:grid-cols-[13rem_minmax(0,1fr)] sm:gap-x-8 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-x-12">
      <header className="col-start-2 row-start-1 space-y-2 sm:space-y-3">
        <h1 className="page-title text-2xl normal-case sm:text-5xl lg:text-6xl">
          {manga.title}
        </h1>
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted-foreground sm:gap-x-5 sm:text-base">
          {manga.year && <span>{manga.year}</span>}
          {manga.status && <span>{CATALOG_STATUSES[manga.status]}</span>}
          {manga.volumes != null && (
            <span>
              {manga.volumes} {manga.volumes === 1 ? "volume" : "volumes"}
            </span>
          )}
          {manga.chapters != null && (
            <span>
              {manga.chapters} {manga.chapters === 1 ? "chapter" : "chapters"}
            </span>
          )}
        </div>
        {genres.length > 0 && (
          <p className="text-sm sm:text-base">{genres.join(", ")}</p>
        )}
      </header>
      <aside className="contents sm:col-start-1 sm:row-span-3 sm:row-start-1 sm:block sm:space-y-5">
        <div className="relative col-start-1 row-start-1 aspect-2/3 overflow-hidden rounded-md bg-muted">
          <Image
            src={manga.cover}
            alt={`${manga.title} cover`}
            fill
            priority
            sizes="(max-width: 399px) 96px, (max-width: 639px) 112px, (max-width: 1023px) 208px, 256px"
            className="object-cover"
          />
        </div>
        <div id="rating" className="col-span-2 space-y-5">
          <StashButton
            signInUrl={signInHref(mangaPath + "#rating")}
            mangaId={manga.id}
            initialStatus={myEntry?.status ?? null}
            isSignedIn={!!session}
          />

          <RatingControls
            key={manga.id}
            signInUrl={signInHref(mangaPath + "#rating")}
            reference={mangaId === null ? manga.id : String(mangaId)}
            initialScore={myRating}
            isSignedIn={!!session}
          />
        </div>
      </aside>
      <div className="col-span-2 max-w-[70ch] space-y-8 sm:col-span-1 sm:col-start-2">
        <CommunityRating summary={community} />
        {synopsis && (
          <section className="space-y-3">
            <h2 className="shelf-title">Synopsis</h2>
            <p className="leading-7 whitespace-pre-line normal-case">
              {synopsis}
            </p>
            {otherDescriptions.length > 0 && (
              <details>
                <summary className="cursor-pointer text-sm font-medium text-primary">
                  Other descriptions
                </summary>
                {otherDescriptions.map((description, index) => (
                  <p
                    className="mt-3 leading-7 whitespace-pre-line normal-case"
                    key={index}
                  >
                    {description}
                  </p>
                ))}
              </details>
            )}
          </section>
        )}
        {tags.length > 0 && (
          <details>
            <summary className="cursor-pointer font-semibold">
              Themes and tags ({tags.length})
            </summary>
            <ul className="mt-4 space-y-3">
              {tags.map((tag) => (
                <li key={tag.id}>
                  <span className="font-medium">{tag.name}</span>
                  {!!tag.rank && (
                    <span className="ml-2 tabular-nums">{tag.rank}%</span>
                  )}
                  {tag.description && (
                    <p className="text-sm text-muted-foreground normal-case">
                      {tag.description}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </details>
        )}
        <p className="text-sm text-muted-foreground">
          Metadata from{" "}
          <a
            className="underline"
            href={manga.attribution.url}
            target="_blank"
            rel="noreferrer"
          >
            {manga.attribution.name}
          </a>
          {manga.score != null && (
            <span className="ml-4">
              {manga.scoreSource} score {manga.score.toFixed(1)} / 10
            </span>
          )}
        </p>
      </div>
      <div className="col-span-2 mt-8 max-w-[70ch] sm:col-span-1 sm:col-start-2">
        <Reviews
          signInUrl={signInHref(mangaPath + "#reviews")}
          reference={mangaId === null ? manga.id : String(mangaId)}
          cursor={cursor}
          initial={reviews}
          ownReview={ownReviews.items[0] ?? null}
          signedIn={!!session}
        />
        <Comments
          signInUrl={signInHref(mangaPath + "#comments")}
          reference={mangaId === null ? manga.id : String(mangaId)}
          mangaId={mangaId}
          initial={comments}
          signedIn={!!session}
        />
      </div>
    </main>
  );
}
