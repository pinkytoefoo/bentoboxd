import { FileText, Mail, CircleUserRound } from "lucide-react";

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
      className="sticky top-0 z-40 w-full border-b backdrop-blur"
      style={{ backgroundColor: "rgba(var(--background), 0.8)" }}
    >
      <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-8">
        <a href="/" className="text-2xl font-semibold">
          bentoboxd
        </a>

        <SearchBar placeholder="looking for a manga?" />

        <div className="flex shrink-0 items-center gap-5">
          {NAVICONS.map((icons) => (
            <Tooltip key={icons.tooltip}>
              <TooltipTrigger render={
                <a
                  href={icons.url}
                  className="flex items-center text-muted-foreground transition-colors hover:text-foreground"
                >
                  <icons.icon className="size-5" />
                  <span className="sr-only">{icons.tooltip}</span>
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
