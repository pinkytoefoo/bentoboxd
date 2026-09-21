import { FileText, Mail, CircleUserRound } from "lucide-react";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

import { SiDiscord } from "@icons-pack/react-simple-icons";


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
        <a href="#" className="text-2xl font-semibold">
          bento-box
        </a>

        <div className="flex items-center gap-8">
          {NAVICONS.map((icons) => (
            <Tooltip key={icons.tooltip}>
              <TooltipTrigger>
                <a
                  href={icons.url}
                  className="flex items-center gap-2"
                >
                  <icons.icon className="size-6" />
                </a>
              </TooltipTrigger>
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
