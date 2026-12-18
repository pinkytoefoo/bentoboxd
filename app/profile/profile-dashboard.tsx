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
import { ProfileEditor } from "./profile-editor";
import { getReviews } from "@/lib/reviews/queries";
import { Reviews } from "@/components/reviews";
import type { ReviewPage } from "@/lib/reviews/queries";

export async function ProfileDashboard({
  name,
  ratingsPage = 1,
  reviewCursor = null,
}: {
  name: string;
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
    <main className="mx-auto min-h-screen max-w-5xl space-y-10 px-5 py-10 sm:px-8">
      <header className="flex flex-wrap items-center justify-between gap-5">
        <div className="flex items-center gap-4">
          <ProfileAvatar image={profile?.avatar ?? null} name={displayName} />
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              {displayName}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {profile?.username ? `@${profile.username}` : "Your profile"}
            </p>
          </div>
        </div>
        {session.user.username && (
          <Link
            href={`/u/${encodeURIComponent(session.user.username)}`}
            className="rounded-lg border px-3.5 py-2 text-sm hover:bg-muted"
          >
            Public profile
          </Link>
        )}
      </header>
      {profile?.bio && (
        <p className="max-w-2xl text-sm leading-6 break-words whitespace-pre-wrap text-muted-foreground">
          {profile.bio}
        </p>
      )}
      <section
        aria-label="Profile statistics"
        className="grid grid-cols-3 divide-x rounded-xl border py-5 text-center"
      >
        {[
          { label: "Bookmarked", value: libraryStats.count },
          { label: "Rated", value: ratings.count },
          {
            label: "Average rating",
            value:
              ratings.average === null
                ? "—"
                : `${ratings.average.toFixed(2)} / 5`,
          },
        ].map((stat) => (
          <div key={stat.label}>
            <p className="text-xl font-semibold tabular-nums">{stat.value}</p>
            <p className="mt-1 text-xs text-muted-foreground">{stat.label}</p>
          </div>
        ))}
      </section>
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
      <ProfileRatings data={ratings} page={ratingsPage} basePath="/profile" />
      <Reviews initial={reviews} cursor={reviewCursor} signedIn />
      <Link
        href="/account"
        className="inline-block text-sm text-muted-foreground underline underline-offset-4"
      >
        Account settings
      </Link>
      <section className="space-y-4">
        <div className="flex justify-between">
          <h2 className="text-xl font-semibold">Recent bookmarks</h2>
          <Link
            href="/library"
            className="text-sm text-muted-foreground hover:underline"
          >
            View library
          </Link>
        </div>
        {entries.length ? (
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
            {entries.map((entry) => (
              <li key={entry.mangaId}>
                <Link
                  href={`/manga/${entry.mangaId}`}
                  className="block space-y-2"
                >
                  <div className="relative aspect-[2/3] overflow-hidden rounded-lg bg-muted">
                    <Image
                      src={entry.cover}
                      alt={entry.title}
                      fill
                      sizes="(max-width: 640px) 45vw, 160px"
                      className="object-cover"
                    />
                  </div>
                  <p className="line-clamp-2 text-sm font-medium">
                    {entry.title}
                  </p>
                  <p className="text-xs text-muted-foreground capitalize">
                    {entry.status}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">No bookmarks yet.</p>
        )}
      </section>
    </main>
  );
}
