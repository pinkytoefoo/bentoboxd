import Image from "next/image";
import Link from "next/link";

export function PinnedManga({
  items,
}: {
  items: { id: number; title: string; cover: string }[];
}) {
  if (!items.length) return null;
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-semibold">Favorites</h2>
      <ul className="grid max-w-2xl grid-cols-2 gap-4 sm:grid-cols-4">
        {items.map((item) => (
          <li key={item.id}>
            <Link
              href={`/manga/${item.id}`}
              className="group block space-y-2 rounded-lg focus-visible:ring-2 focus-visible:ring-primary"
            >
              <div className="relative aspect-[2/3] overflow-hidden rounded-lg bg-muted">
                <Image
                  src={item.cover}
                  alt={item.title}
                  fill
                  sizes="160px"
                  className="object-cover transition group-hover:opacity-80"
                />
              </div>
              <p className="line-clamp-2 text-sm font-medium">{item.title}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
