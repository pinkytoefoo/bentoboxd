import { CircleUserRound, LogIn, UserPlus } from "lucide-react";
import { SiDiscord } from "@icons-pack/react-simple-icons";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import SearchBar from "./search";

import { headers } from "next/headers";
import { auth } from "@/lib/auth";

const NAVICONS = [
  {
    tooltip: "Discord",
    icon: SiDiscord,
    url: "/discord",
  },
] as const;

export default async function Navbar() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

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
          className="shrink-0 text-2xl font-bold tracking-tight"
        >
          bentoboxd
        </a>

        <SearchBar placeholder="looking for a manga?" />

        <div className="flex shrink-0 items-center gap-3">
          {NAVICONS.map(({ tooltip, icon: Icon, url }) => (
            <Tooltip key={tooltip}>
              <TooltipTrigger
                render={
                  <a
                    href={url}
                    aria-label={tooltip}
                    className="
                      flex size-12 items-center justify-center
                      rounded-2xl bg-muted/50
                      text-muted-foreground shadow-sm
                      transition-all duration-200
                      hover:bg-muted hover:text-foreground
                      hover:shadow-md active:scale-95
                    "
                  >
                    <Icon className="size-5" />
                  </a>
                }
              />
              <TooltipContent>
                <p>{tooltip}</p>
              </TooltipContent>
            </Tooltip>
          ))}

          {session ? (
            <Tooltip>
              <TooltipTrigger
                render={
                  <a
                    href="/profile"
                    aria-label="Profile"
                    className="
                      flex size-12 items-center justify-center
                      rounded-2xl bg-muted/50
                      text-muted-foreground shadow-sm
                      transition-all duration-200
                      hover:bg-muted hover:text-foreground
                      hover:shadow-md active:scale-95
                    "
                  >
                    <CircleUserRound className="size-5" />
                  </a>
                }
              />
              <TooltipContent>
                <p>Profile</p>
              </TooltipContent>
            </Tooltip>
          ) : (
            <div className="flex items-center gap-2">
              <a
                href="/auth/login"
                className="
                  inline-flex h-10 items-center justify-center gap-2
                  rounded-xl border border-border px-3
                  text-sm font-medium
                  transition-colors hover:bg-muted
                "
              >
                <LogIn className="size-4" />
                Log in
              </a>

              <a
                href="/auth"
                className="
                  inline-flex h-10 items-center justify-center gap-2
                  rounded-xl bg-primary px-3
                  text-sm font-medium text-primary-foreground
                  transition-opacity hover:opacity-90
                "
              >
                <UserPlus className="size-4" />
                Sign up
              </a>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
}