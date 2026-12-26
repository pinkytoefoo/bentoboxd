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
import { CATALOG_REFERENCE_PATTERN } from "@/lib/catalog/reference";
import readingRoom from "@/app/reading-room.module.css";
import { readingRoomDisplay } from "@/app/reading-room-font";
import styles from "./manga-detail.module.css";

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
  if (!CATALOG_REFERENCE_PATTERN.test(id)) {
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
    <main
      className={`${readingRoomDisplay.variable} ${readingRoom.readingRoom} ${styles.page}`}
    >
      {manga.banner && (
        <div className={styles.banner} aria-hidden="true">
          <Image
            src={manga.banner}
            alt=""
            fill
            preload
            sizes="100vw"
            className={styles.bannerImage}
          />
        </div>
      )}
      <article
        className={styles.spread}
        aria-labelledby="manga-title"
        data-long-title={manga.title.length > 60 ? "" : undefined}
      >
        <header className={styles.identity}>
          <h1
            id="manga-title"
            className={`${readingRoom.display} ${styles.title}`}
          >
            {manga.title}
          </h1>
          <div className={styles.facts}>
            <div className={styles.metadata}>
              {manga.year && <span>{manga.year}</span>}
              {manga.status && <span>{CATALOG_STATUSES[manga.status]}</span>}
              {manga.volumes != null && (
                <span>
                  {manga.volumes} {manga.volumes === 1 ? "volume" : "volumes"}
                </span>
              )}
              {manga.chapters != null && (
                <span>
                  {manga.chapters}{" "}
                  {manga.chapters === 1 ? "chapter" : "chapters"}
                </span>
              )}
            </div>
            <CommunityRating summary={community} />
          </div>
        </header>
        <div className={styles.cover}>
          <Image
            src={manga.cover}
            alt={`${manga.title} cover`}
            fill
            preload
            sizes="(max-width: 314px) 88px, (max-width: 485px) 28vw, (max-width: 719px) 136px, (max-width: 1200px) 24vw, 288px"
          />
        </div>
        <div
          id="rating"
          className={styles.actions}
          data-guest={session ? undefined : ""}
        >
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
        <div className={styles.content}>
          <section className="space-y-3">
            <div className={styles.overviewHeading}>
              {synopsis && (
                <h2 className={readingRoom.sectionTitle}>Synopsis</h2>
              )}
              <nav aria-label="On this page" className={styles.jumpLinks}>
                <a href="#reviews">Reviews</a>
                <a href="#comments">Comments</a>
              </nav>
            </div>
            {synopsis && <p className={styles.synopsis}>{synopsis}</p>}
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
          {(genres.length > 0 || tags.length > 0) && (
            <details>
              <summary className="w-fit cursor-pointer font-semibold">
                {genres.length > 0 ? "Genres" : "Themes and tags"}
                {genres.length > 0 && tags.length > 0 && " and themes"}
              </summary>
              {genres.length > 0 && <p className="mt-3">{genres.join(", ")}</p>}
              {tags.length > 0 && (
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
              )}
            </details>
          )}
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
            {manga.score != null && (
              <p>
                {manga.scoreSource} score {manga.score.toFixed(1)} / 10
              </p>
            )}
          </div>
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
      </article>
    </main>
  );
}
