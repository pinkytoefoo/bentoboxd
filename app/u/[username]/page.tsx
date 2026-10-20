// app/u/[username]/page.tsx
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db } from "@/drizzle/db";
import { manga, mangaEntry, stashStatus } from "@/drizzle/schemas/manga";
import { user } from "@/drizzle/schema";

const SECTION_TITLES = {
  reading: "reading",
  completed: "completed",
  planned: "planned",
  dropped: "dropped",
} as const;

type Props = { params: Promise<{ username: string }> };

export async function generateMetadata({ params }: Props) {
  const { username } = await params;
  return { title: `${username}'s manga stash` };
}

export default async function ProfilePage({ params }: Props) {
  const { username } = await params;

  const [profile] = await db
    .select({ id: user.id, username: user.username, name: user.name, createdAt: user.createdAt })
    .from(user)
    .where(eq(user.username, username.toLowerCase()))
    .limit(1);

  if (!profile) notFound();

  const entries = await db
    .select({
      mangaId: manga.id,
      title: manga.title,
      cover: manga.cover,
      status: mangaEntry.status,
      isFavorite: mangaEntry.isFavorite,
    })
    .from(mangaEntry)
    .innerJoin(manga, eq(manga.id, mangaEntry.mangaId))
    .where(eq(mangaEntry.userId, profile.id))
    .orderBy(desc(mangaEntry.updatedAt));

  const favorites = entries.filter((e) => e.isFavorite);

  return (
    <main className="mx-auto max-w-6xl space-y-10 px-4 py-12 sm:px-6 lg:px-8">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">@{profile.username}</h1>
        <p className="text-sm text-muted-foreground">
          {entries.length} manga stashed
        </p>
      </header>

      {favorites.length > 0 && (
        <Shelf title="Favorites" items={favorites} />
      )}

      {stashStatus.map((status) => {
        const items = entries.filter((e) => e.status === status);
        if (items.length === 0) return null;
        return <Shelf key={status} title={SECTION_TITLES[status]} items={items} />;
      })}

      {entries.length === 0 && (
        <p className="text-muted-foreground">Nothing in this stash yet.</p>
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
        <div className="h-5 w-1 rounded-full bg-primary" />
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
          {items.length}
        </span>
      </div>
      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6">
        {items.map((m) => (
          <li key={m.mangaId}>
            <Link href={`/manga/${m.mangaId}`} className="group block space-y-2">
              <div className="relative aspect-[2/3] overflow-hidden rounded-lg border border-border/70 bg-muted">
                <Image
                  src={m.cover}
                  alt={m.title}
                  fill
                  sizes="(max-width: 640px) 33vw, 180px"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <p className="line-clamp-2 text-xs font-medium text-foreground/80">{m.title}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}