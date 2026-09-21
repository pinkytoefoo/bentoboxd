"use client";

import Image from "next/image";
import Link from "next/link";
import { 
  Star, 
  BookOpen, 
  CheckCircle2, 
  Clock, 
  Bookmark, 
  MoreHorizontal, 
  Plus 
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";

export interface MangaCardProps {
  id: string;
  title: string;
  coverImage: string;
  type?: "manga" | "manhwa" | "manhua" | "novel";
  status?: "RELEASING" | "FINISHED" | "HIATUS" | "UPCOMING";
  score?: number; // e.g., 8.5 out of 10 or 85%
  chaptersCount?: number;
  userProgress?: {
    status?: "reading" | "completed" | "plan_to_read" | "dropped";
    chapter?: number;
    rating?: number;
  };
  genres?: string[];
  onQuickLog?: (mangaId: string) => void;
  onUpdateStatus?: (mangaId: string, status: string) => void;
}

export function MangaCard({
  id,
  title,
  coverImage,
  type = "manga",
  status = "RELEASING",
  score,
  chaptersCount,
  userProgress,
  genres = [],
  onQuickLog,
  onUpdateStatus,
}: MangaCardProps) {
  
  const typeColors = {
    manga: "bg-purple-500 text-white border-amber-500/20",
    manhwa: "bg-sky-500/10 text-sky-500 border-sky-500/20",
    manhua: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
    novel: "bg-purple-500/10 text-purple-500 border-purple-500/20",
  };

  const getStatusIcon = (status?: string) => {
    switch (status) {
      case "completed": return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />;
      case "reading": return <Clock className="w-3.5 h-3.5 text-sky-400" />;
      case "plan_to_read": return <Bookmark className="w-3.5 h-3.5 text-amber-400" />;
      default: return null;
    }
  };

  return (
    <div className="group relative flex flex-col bg-card rounded-xl overflow-hidden border border-border/60 hover:border-border transition-all duration-300 hover:shadow-xl hover:shadow-primary/5">
      
      {/* Poster Image Container (Aspect Ratio 3:4 standard for manga/books) */}
      <div className="relative bg-purple aspect-[3/4] w-full overflow-hidden bg-muted">
        <Image
          src={coverImage || "/placeholder-cover.jpg"}
          alt={title}
          fill
          className="object-cover transition-transform duration-500 group-hover:scale-105"
          sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 20vw"
        />

        {/* Top Overlay Badges */}
        <div className="absolute top-2 left-2 right-2 flex items-center justify-between pointer-events-none">
          <Badge variant="outline" className={`backdrop-md uppercase text-[10px] font-semibold tracking-wider ${typeColors[type]}`}>
            {type}
          </Badge>

          {score && (
            <div className="flex items-center gap-1 bg-background/80 backdrop-blur-md px-2 py-0.5 rounded-full text-xs font-bold text-foreground border border-white/10 shadow-sm">
              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
              <span>{score}</span>
            </div>
          )}
        </div>

        {/* User Progress Indicator Ribbon (If logged in & tracking) */}
        {userProgress?.status && (
          <div className="absolute bottom-0 inset-x-0 bg-background/90 backdrop-blur-md px-3 py-1.5 border-t border-border/40 flex items-center justify-between text-xs">
            <div className="flex items-center gap-1.5 font-medium text-muted-foreground">
              {getStatusIcon(userProgress.status)}
              <span className="capitalize">{userProgress.status.replace("_", " ")}</span>
            </div>
            <span className="font-semibold text-foreground">
              Ch. {userProgress.chapter || 0} {chaptersCount ? `/ ${chaptersCount}` : ""}
            </span>
          </div>
        )}

        {/* Quick Actions Hover Overlay (Letterboxd Style Action Drawer) */}
        <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-150 transition-opacity duration-200 flex items-end p-3 backdrop-blur-[2px]">
          <div className="w-full flex items-center gap-2">
            <Button 
              size="sm" 
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90 text-xs h-8 shadow-md"
              onClick={() => onQuickLog?.(id)}
            >
              <Plus className="w-3.5 h-3.5 mr-1.5" /> Log Chapter
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger render={
                <Button size="icon" variant="secondary" className="h-8 w-8 shrink-0 bg-background/80 backdrop-blur-md hover:bg-background">
                  <MoreHorizontal className="w-4 h-4" />
                </Button>
              }>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem onClick={() => onUpdateStatus?.(id, "reading")}>
                  <Clock className="w-4 h-4 mr-2 text-sky-400" /> Reading
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onUpdateStatus?.(id, "completed")}>
                  <CheckCircle2 className="w-4 h-4 mr-2 text-emerald-400" /> Completed
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onUpdateStatus?.(id, "plan_to_read")}>
                  <Bookmark className="w-4 h-4 mr-2 text-amber-400" /> Plan to Read
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem render={
                  <Link href={`/manga/${id}`} className="cursor-pointer">
                    View Full Details
                  </Link>
                }>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      {/* Card Info Section */}
      <div className="p-3 flex flex-col flex-grow justify-between gap-2">
        <div>
          <Link href={`/manga/${id}`} className="block">
            <h3 className="font-semibold text-sm line-clamp-1 text-foreground group-hover:text-primary transition-colors" title={title}>
              {title}
            </h3>
          </Link>
          
          {/* Genres Micro-tags */}
          <div className="flex flex-wrap gap-1 mt-1.5">
            {genres.slice(0, 2).map((genre) => (
              <span key={genre} className="text-[10px] text-muted-foreground bg-secondary px-1.5 py-0.5 rounded">
                {genre}
              </span>
            ))}
            {genres.length > 2 && (
              <span className="text-[10px] text-muted-foreground px-0.5 py-0.5">
                +{genres.length - 2}
              </span>
            )}
          </div>
        </div>

        {/* Footer info (Release Status or Chapters count) */}
        <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-2 border-t border-border/40">
          <span className="flex items-center gap-1">
            <BookOpen className="w-3 h-3" />
            {chaptersCount ? `${chaptersCount} chapters` : "Ongoing"}
          </span>
          <span className={`uppercase text-[9px] font-bold px-1.5 py-0.5 rounded ${status === 'FINISHED' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-blue-500/10 text-blue-500'}`}>
            {status}
          </span>
        </div>
      </div>

    </div>
  );
}