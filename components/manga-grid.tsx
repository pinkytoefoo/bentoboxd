import type { Manga } from "@/types/manga";
import { MangaCard } from "@/components/manga-card";

type MangaGridProps = {
  manga: Manga[];
  averages: Map<string, number>;
  className?: string;
};

export function MangaGrid({ manga, className, averages }: MangaGridProps) {
  return (
    <div className={["covers", className].filter(Boolean).join(" ")}>
      {manga.map((item) => (
        <MangaCard key={item.id} manga={item} average={averages.get(item.id)} />
      ))}
    </div>
  );
}
