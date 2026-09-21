"use client"

import { MangaCard, MangaCardProps } from "@/components/manga-card";

const MOCK_MANGA_LIST: MangaCardProps[] = [
  {
    id: "solo-leveling",
    title: "Solo Leveling",
    coverImage: "https://cdn.myanimelist.net/images/manga/2/213145.jpg",
    type: "manhwa",
    status: "FINISHED",
    score: 8.8,
    chaptersCount: 179,
    genres: ["Action", "Fantasy", "Adventure"],
    userProgress: {
      status: "completed",
      chapter: 179,
      rating: 5,
    }
  },
  {
    id: "berserk",
    title: "Berserk",
    coverImage: "https://cdn.myanimelist.net/images/manga/1/157931.jpg",
    type: "manga",
    status: "RELEASING",
    score: 9.4,
    chaptersCount: 376,
    genres: ["Action", "Drama", "Fantasy", "Horror"],
    userProgress: {
      status: "reading",
      chapter: 142,
    }
  },
  {
    id: "real",
    title: "REAL",
    coverImage: "https://s4.anilist.co/file/anilistcdn/media/manga/cover/large/bx30657-AzyyUOWMJ6fd.png",
    type: "manga",
    status: "HIATUS",
    score: 8.6,
    chaptersCount: 185,
    genres: ["Seinin", "Sports", "Guilt"],
    userProgress: {
      status: "plan_to_read",
      chapter: 0,
    }
  },
  {
    id: "vagabond",
    title: "Vagabond",
    coverImage: "https://cdn.myanimelist.net/images/manga/1/259070.jpg",
    type: "manga",
    status: "HIATUS",
    score: 9.2,
    chaptersCount: 327,
    genres: ["Action", "Adventure", "Historical"],
  }
];

export default function Home() {
  return (
    <main className="min-h-screen bg-background text-foreground p-6 md:p-12">
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border pb-6">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight">Explore Manga Library</h1>
            <p className="text-muted-foreground text-sm mt-1">
              Track, log, and review your favorite manga, manhwa, manhua, and other light novels.
            </p>
          </div>
        </div>

        {/* manga grid of cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4 md:gap-6">
          {MOCK_MANGA_LIST.map((manga) => (
            <MangaCard 
              key={manga.id} 
              {...manga} 
              onQuickLog={(id) => console.log("Quick log chapter for:", id)}
              onUpdateStatus={(id, status) => console.log(`Update ${id} to ${status}`)}
            />
          ))}
        </div>

      </div>
    </main>
  );
}
