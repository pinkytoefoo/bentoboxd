import { CircleUserRound, Link } from "lucide-react";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

import { SiDiscord } from "@icons-pack/react-simple-icons";
import SearchBar from "./search";


const NAVICONS = [
  {
    tooltip: "Discord",
    icon: SiDiscord,
    url: "/discord",
  },
  {
    tooltip: "Profile",
    icon: CircleUserRound,
    url: "/profile",
  },
] as const;

export default function Navbar() {
  return (
    <nav
      className="
        sticky top-0 z-40
        w-full
        border-b border-border/40
        backdrop-blur-xl
      "
      style={{ backgroundColor: "rgba(var(--background), 0.85)" }}
    >
      <div className="relative mx-auto flex h-20 max-w-5xl items-center justify-between gap-8 px-6">
        <a
          href="/"
          className="
            shrink-0
            text-2xl
            font-bold
            tracking-tight
          "
        >
          bentoboxd
        </a>

        <SearchBar placeholder="looking for a manga?" />

        <div className="flex shrink-0 items-center gap-3">
          {NAVICONS.map((icons) => (
            <Tooltip key={icons.tooltip}>
              <TooltipTrigger render={
                <a
                  href={icons.url}
                  className="
                    flex size-12 items-center justify-center
                    rounded-2xl
                    bg-muted/50
                    text-muted-foreground
                    shadow-sm
                    transition-all duration-200

                    hover:bg-muted
                    hover:text-foreground
                    hover:shadow-md
                    active:scale-95
                  "
                >
                  <icons.icon className="size-5" />
                  <span className="sr-only">
                    {icons.tooltip}
                  </span>
                </a>
              } />
              <TooltipContent>
                <p>{icons.tooltip}</p>
              </TooltipContent>
            </Tooltip>
          ))}
        </div>
      </div>
    </nav>
  );
}
