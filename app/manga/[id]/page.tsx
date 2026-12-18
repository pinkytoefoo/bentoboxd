import Image from "next/image";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { and, eq } from "drizzle-orm";
import { resolveMangaPage, findLibraryManga } from "@/lib/catalog/library";
import { Star, BookOpen, Library, CalendarDays } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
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
    <main className="relative min-h-screen overflow-hidden bg-background text-foreground">
      {/* banner */}
      {manga.banner && (
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[460px]">
          <Image
            src={manga.banner}
            alt=""
            fill
            priority
            sizes="100vw"
            className="object-cover object-center opacity-30"
          />
          <div className="absolute inset-0 bg-background/35" />
          <div className="absolute inset-0 bg-gradient-to-b from-background/20 via-background/65 to-background" />
          <div className="absolute inset-0 bg-gradient-to-r from-background/50 via-transparent to-background/50" />
        </div>
      )}

      <div className="relative z-10 mx-auto max-w-6xl px-4 pt-10 pb-20 sm:px-6 sm:pt-16 lg:px-8">
        <div className="grid items-start gap-8 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-12">
          {/* cover and user actions */}
          <aside className="mx-auto w-full max-w-[280px] space-y-4 lg:sticky lg:top-8 lg:mx-0">
            <div className="group relative aspect-[2/3] overflow-hidden rounded-xl border border-white/10 bg-muted shadow-2xl shadow-black/20">
              <Image
                src={manga.cover}
                alt={`${manga.title} cover`}
                fill
                priority
                sizes="280px"
                className="object-cover transition-transform duration-500 group-hover:scale-[1.025]"
              />
              <div className="pointer-events-none absolute inset-0 ring-1 ring-white/10 ring-inset" />
            </div>

            <div className="space-y-3 rounded-xl border border-border/70 bg-card/90 p-4 shadow-lg backdrop-blur-xl">
              <div className="flex items-center gap-2">
                <Library className="h-4 w-4 text-primary" />
                <h2 className="text-sm font-semibold">Your collection</h2>
              </div>

              {/* add to stash (client component) */}
              <StashButton
                mangaId={manga.id}
                initialStatus={myEntry?.status ?? null}
                isSignedIn={!!session}
              />

              <RatingControls
                key={manga.id}
                reference={mangaId === null ? manga.id : String(mangaId)}
                initialScore={myRating}
                isSignedIn={!!session}
              />

              <p className="text-center text-xs leading-relaxed text-muted-foreground">
                keep track of the manga you love.
              </p>

              <div className="grid grid-cols-2 divide-x divide-border border-t border-border pt-4">
                <div className="px-2 text-center">
                  <BookOpen className="mx-auto mb-1.5 h-4 w-4 text-muted-foreground" />
                  <p className="text-lg font-bold tabular-nums">
                    {manga.chapters ?? "—"}
                  </p>
                  <p className="text-xs text-muted-foreground">chapters</p>
                </div>
                <div className="px-2 text-center">
                  <Library className="mx-auto mb-1.5 h-4 w-4 text-muted-foreground" />
                  <p className="text-lg font-bold tabular-nums">
                    {manga.volumes ?? "—"}
                  </p>
                  <p className="text-xs text-muted-foreground">volumes</p>
                </div>
              </div>
            </div>
          </aside>

          {/* details */}
          <section className="min-w-0 space-y-8 pt-1">
            <header className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                {manga.status && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-card/70 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur">
                    <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                    {manga.status}
                  </span>
                )}
                {manga.year && (
                  <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                    <CalendarDays className="h-3.5 w-3.5" />
                    {manga.year}
                  </span>
                )}
              </div>

              <h1 className="max-w-4xl text-3xl leading-tight font-bold tracking-tight sm:text-4xl lg:text-5xl">
                {manga.title}
              </h1>

              {manga.score !== undefined && manga.score !== null && (
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1.5 rounded-lg border border-amber-500/20 bg-amber-500/10 px-3 py-2">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    <span className="text-base font-bold tabular-nums">
                      {manga.score.toFixed(1)}
                    </span>
                    <span className="text-xs text-muted-foreground">/ 10</span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {manga.scoreSource}
                  </span>
                </div>
              )}

              {genres.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {genres.map((genre) => (
                    <span
                      key={genre}
                      className="rounded-full border border-border/70 bg-card/60 px-3 py-1.5 text-xs font-medium text-foreground/80 transition-colors hover:bg-muted"
                    >
                      {genre}
                    </span>
                  ))}
                </div>
              )}
            </header>

            <CommunityRating summary={community} />

            {/* synopsis */}
            {manga.description && (
              <section className="space-y-4 border-t border-border/70 pt-6">
                <div className="flex items-center gap-2">
                  <div className="h-5 w-1 rounded-full bg-primary" />
                  <h2 className="text-lg font-semibold tracking-wide">
                    synopsis
                  </h2>
                </div>

                <div className="manga-synopsis max-w-3xl text-[15px] leading-7 text-muted-foreground [&_a]:text-primary [&_a]:underline [&_em]:text-foreground/90 [&_li]:my-1 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_p]:mb-4 [&_p:last-child]:mb-0 [&_strong]:font-semibold [&_strong]:text-foreground [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-6">
                  <p className="whitespace-pre-line">{manga.description}</p>
                </div>
              </section>
            )}

            {/* tags */}
            {tags.length > 0 && (
              <section className="space-y-4 border-t border-border/70 pt-6">
                <div className="flex items-center justify-between gap-3">
                  <div className="space-y-1">
                    <h2 className="text-lg font-semibold tracking-wide">
                      themes & tags
                    </h2>
                    <p className="text-sm text-muted-foreground">
                      explore the themes found in this manga.
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">
                    {tags.length} tags
                  </span>
                </div>

                <div className="flex max-w-4xl flex-wrap gap-2">
                  {tags.map((tag) => (
                    <Tooltip key={tag.id}>
                      <TooltipTrigger
                        render={
                          <span className="inline-flex cursor-help items-center gap-2 rounded-lg border border-border/70 bg-card/50 px-3 py-2 text-sm text-foreground/80 transition hover:border-primary/40 hover:bg-muted">
                            <span>{tag.name.toLowerCase()}</span>
                            {tag.rank && (
                              <span className="text-xs text-muted-foreground tabular-nums">
                                {tag.rank !== undefined ? `${tag.rank}%` : ""}
                              </span>
                            )}
                          </span>
                        }
                      />
                      <TooltipContent
                        side="top"
                        sideOffset={6}
                        className="max-w-xs border border-border bg-popover px-3 py-2 text-sm leading-relaxed text-popover-foreground shadow-xl"
                      >
                        {tag.description || tag.name}
                      </TooltipContent>
                    </Tooltip>
                  ))}
                </div>
              </section>
            )}
            <p className="text-xs text-muted-foreground">
              Metadata and external scores from{" "}
              <a
                href={manga.attribution.url}
                target="_blank"
                rel="noreferrer"
                className="underline underline-offset-4"
              >
                {manga.attribution.name}
              </a>
              .
            </p>
          </section>
        </div>
        <div className="mt-12">
          <Reviews
            reference={mangaId === null ? manga.id : String(mangaId)}
            cursor={cursor}
            initial={reviews}
            ownReview={ownReviews.items[0] ?? null}
            signedIn={!!session}
          />
        </div>
        <Comments
          reference={mangaId === null ? manga.id : String(mangaId)}
          mangaId={mangaId}
          initial={comments}
          signedIn={!!session}
        />
      </div>
    </main>
  );
}
