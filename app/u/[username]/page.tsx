// app/u/[username]/page.tsx
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db } from "@/drizzle/db";
import { manga, mangaEntry, STASH_STATUS } from "@/drizzle/schemas/manga";
import { user } from "@/drizzle/schema";
import { getProfileRatings } from "@/lib/ratings/queries";
import { ProfileRatings } from "@/components/profile-ratings";
import { getProfile, getProfilePins } from "@/lib/profiles/queries";
import { ProfileAvatar } from "@/components/profile-avatar";
import { PinnedManga } from "@/components/pinned-manga";
import { headers } from "next/headers";
import { auth } from "@/lib/auth/auth";
import { getReviews } from "@/lib/reviews/queries";
import { Reviews } from "@/components/reviews";
import { reviewCursor, type ReviewParams } from "@/lib/reviews/pagination";

import { statusLabels } from "@/lib/library/validation";
type Props = {
  params: Promise<{ username: string }>;
  searchParams: Promise<ReviewParams>;
};

export async function generateMetadata({ params }: Props) {
  const { username } = await params;

  return { title: `${username}'s library` };
}

export default async function ProfilePage({ params, searchParams }: Props) {
  const { username } = await params;
  const session = await auth.api.getSession({ headers: await headers() });

  const [profile] = await db
    .select({
      id: user.id,
      username: user.username,
      name: user.name,
      createdAt: user.createdAt,
    })
    .from(user)
    .where(eq(user.username, username.toLowerCase()))
    .limit(1);

  if (!profile) {
    notFound();
  }

  const entries = await db
    .select({
      mangaId: manga.id,
      title: manga.title,
      cover: manga.cover,
      status: mangaEntry.status,
    })
    .from(mangaEntry)
    .innerJoin(manga, eq(manga.id, mangaEntry.mangaId))
    .where(eq(mangaEntry.userId, profile.id))
    .orderBy(desc(mangaEntry.updatedAt));

  const query = await searchParams;
  const cursor = reviewCursor(query);
  const ratingsPage =
    typeof query.ratingsPage === "string" ? query.ratingsPage : undefined;
  const page = Math.min(
    10000,
    Math.max(1, Number.parseInt(ratingsPage ?? "1", 10) || 1)
  );
  const [ratings, customization, pins, reviews] = await Promise.all([
    getProfileRatings(profile.id, page),
    getProfile(profile.id),
    getProfilePins(profile.id),
    getReviews({ authorId: profile.id }, session?.user.id ?? null, cursor),
  ]);

  return (
    <main className="wrap space-y-(--section-gap) pt-6 pb-12">
      <div className="reader-intro">
        <header className="space-y-4">
          <div className="flex items-center gap-4">
            <ProfileAvatar
              size={80}
              image={customization?.avatar ?? null}
              name={customization?.displayName ?? profile.name}
            />
            <div>
              <h1 className="page-title normal-case">
                {customization?.displayName ?? profile.name}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground normal-case">
                @{profile.username}
              </p>
            </div>
          </div>
          {customization?.bio && (
            <p className="max-w-2xl leading-6 break-words whitespace-pre-wrap normal-case">
              {customization.bio}
            </p>
          )}
          <p className="text-sm text-muted-foreground">
            {entries.length} saved manga
          </p>
        </header>

        <PinnedManga items={pins} />
      </div>

      <ProfileRatings
        data={ratings}
        page={page}
        basePath={`/u/${encodeURIComponent(username)}`}
      />

      <Reviews initial={reviews} cursor={cursor} signedIn={!!session} />

      {STASH_STATUS.map((status) => {
        const items = entries.filter((e) => e.status === status);
        if (items.length === 0) return null;
        return (
          <Shelf key={status} title={statusLabels[status]} items={items} />
        );
      })}

      {entries.length === 0 && (
        <p className="text-muted-foreground">No saved manga yet.</p>
      )}
    </main>
  );
}

function Shelf({
  title,
  items,
}: {
  title: string;
  items: { mangaId: number; title: string; cover: string }[];
}) {
  return (
    <section className="space-y-4">
      <div className="flex items-center gap-2">
        <h2 className="shelf-title">{title}</h2>
        <span className="text-sm text-muted-foreground">{items.length}</span>
      </div>
      <ul className="covers">
        {items.map((m) => (
          <li key={m.mangaId}>
            <Link
              href={`/manga/${m.mangaId}`}
              className="group block space-y-2"
            >
              <div className="book">
                <Image
                  src={m.cover}
                  alt=""

                  fill
                  sizes="(max-width: 640px) 33vw, 180px"
                  className="object-cover group-hover:opacity-85"
                />
              </div>
              <p className="line-clamp-2 text-sm font-medium text-foreground/80 normal-case">
                {m.title}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
