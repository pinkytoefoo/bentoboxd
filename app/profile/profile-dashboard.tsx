import Image from "next/image";
import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/drizzle/db";
import { manga, mangaEntry } from "@/drizzle/schemas/manga";
import { auth } from "@/lib/auth/auth";
import { getProfileRatings } from "@/lib/ratings/queries";
import { ProfileRatings } from "@/components/profile-ratings";
import { getProfile, getProfilePins } from "@/lib/profiles/queries";
import { ProfileAvatar } from "@/components/profile-avatar";
import { PinnedManga } from "@/components/pinned-manga";
import { ProfileEditor } from "./profile-editor";
import { getReviews } from "@/lib/reviews/queries";
import { Reviews } from "@/components/reviews";
import type { ReviewPage } from "@/lib/reviews/queries";

export async function ProfileDashboard({
  name,
  editing,
  ratingsPage = 1,
  reviewCursor = null,
}: {
  name: string;
  editing: boolean;
  ratingsPage?: number;
  reviewCursor?: ReviewPage["next"];
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/auth/login");

  const [profile, pins, ratings, entries, [libraryStats]] = await Promise.all([
    getProfile(session.user.id),
    getProfilePins(session.user.id),
    getProfileRatings(session.user.id, ratingsPage),
    db
      .select({
        mangaId: manga.id,
        title: manga.title,
        cover: manga.cover,
        status: mangaEntry.status,
      })
      .from(mangaEntry)
      .innerJoin(manga, eq(manga.id, mangaEntry.mangaId))
      .where(eq(mangaEntry.userId, session.user.id))
      .orderBy(desc(mangaEntry.updatedAt))
      .limit(6),
    db
      .select({ count: sql<number>`count(*)::integer` })
      .from(mangaEntry)
      .where(eq(mangaEntry.userId, session.user.id)),
  ]);

  const displayName = profile?.displayName ?? name;
  const reviews = await getReviews(
    { authorId: session.user.id },
    session.user.id,
    reviewCursor
  );

  return (
    <main className="wrap space-y-(--section-gap) pt-6 pb-12">
      <div className="reader-intro">
        <div className="space-y-5">
          <header className="flex flex-wrap items-center justify-between gap-5">
            <div className="flex min-w-0 items-center gap-4">
              <ProfileAvatar
                size={80}
                image={profile?.avatar ?? null}
                name={displayName}
              />
              <div>
                <h1 className="page-title normal-case">{displayName}</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  {profile?.username ? (
                    <span className="normal-case">@{profile.username}</span>
                  ) : (
                    "Your profile"
                  )}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-5">
              <Link
                href="/account"
                className="inline-block text-sm text-muted-foreground underline underline-offset-4"
              >
                Account settings
              </Link>
              {session.user.username && (
                <Link
                  href={`/u/${encodeURIComponent(session.user.username)}`}
                  className="rounded-lg border px-3.5 py-2 text-sm hover:bg-muted"
                >
                  Public profile
                </Link>
              )}
            </div>
          </header>
          {profile?.bio && (
            <p className="max-w-2xl leading-6 break-words whitespace-pre-wrap normal-case">
              {profile.bio}
            </p>
          )}
          <section
            aria-label="Profile statistics"
            className="flex flex-wrap gap-x-10 gap-y-3"
          >
            {[
              { label: "Saved", value: libraryStats.count },
              { label: "Rated", value: ratings.count },
            ].map((stat) => (
              <div key={stat.label}>
                <p className="shelf-title tabular-nums">{stat.value}</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  {stat.label}
                </p>
              </div>
            ))}
          </section>
        </div>
        <PinnedManga items={pins} />
      </div>
      <details id="edit-profile" open={editing}>
        <summary className="w-fit cursor-pointer text-sm font-semibold text-primary hover:underline">
          Edit profile
        </summary>
        <ProfileEditor
          initial={{
            displayName,
            bio: profile?.bio ?? "",
            avatar: profile?.avatar ?? null,
          }}
          initialPins={pins.map((pin) => ({
            reference: String(pin.id),
            title: pin.title,
            cover: pin.cover,
          }))}
        />
      </details>
      <ProfileRatings data={ratings} page={ratingsPage} basePath="/profile" />
      <Reviews initial={reviews} cursor={reviewCursor} signedIn />
      <section className="space-y-4">
        <div className="flex justify-between">
          <h2 className="shelf-title">Recently saved</h2>
          <Link
            href="/library"
            className="text-sm text-muted-foreground hover:underline"
          >
            View library
          </Link>
        </div>
        {entries.length ? (
          <ul className="covers">
            {entries.map((entry) => (
              <li key={entry.mangaId}>
                <Link
                  href={`/manga/${entry.mangaId}`}
                  className="block space-y-2"
                >
                  <div className="book">
                    <Image
                      src={entry.cover}
                      alt=""
                      fill
                      sizes="(max-width: 640px) 45vw, 160px"
                      className="object-cover"
                    />
                  </div>
                  <p className="line-clamp-2 text-sm font-medium normal-case">
                    {entry.title}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {entry.status}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">
            <Link href="/manga/search" className="underline underline-offset-4">
              Find your first manga
            </Link>
          </p>
        )}
      </section>
    </main>
  );
}
