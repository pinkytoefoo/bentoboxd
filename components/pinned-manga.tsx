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
      <h2 className="shelf-title">Favorites</h2>
      <ul className="grid max-w-4xl grid-cols-2 gap-4 sm:grid-cols-4">
        {items.map((item) => (
          <li key={item.id}>
            <Link
              href={`/manga/${item.id}`}
              className="group block space-y-2 rounded-lg focus-visible:ring-2 focus-visible:ring-primary"
            >
              <div className="book">
                <Image
                  src={item.cover}
                  alt=""
                  fill
                  sizes="(max-width:640px) 44vw, 212px"
                  className="object-cover transition group-hover:opacity-80"
                />
              </div>
              <p className="line-clamp-2 font-bold tracking-tight normal-case">
                {item.title}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
