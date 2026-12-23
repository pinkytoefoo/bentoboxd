"use client";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Search } from "lucide-react";

export default function SearchBar({ placeholder }: { placeholder: string }) {
  if (usePathname() === "/manga/search") return null;
  return (
    <div className="order-last flex w-full items-center gap-4 sm:order-none sm:max-w-sm sm:min-w-0 sm:flex-1">
      <form
        action="/manga/search"
        method="get"
        className="relative min-w-0 flex-1"
      >
        <label htmlFor="search" className="sr-only">
          Search
        </label>

        <Search
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground transition-colors"
        />

        <input
          id="search"
          type="search"
          placeholder={placeholder}
          name="q"
          maxLength={200}
          className="h-10 w-full rounded-md bg-muted pr-3 pl-10 text-base normal-case placeholder:text-muted-foreground placeholder:lowercase focus-visible:ring-2 focus-visible:ring-ring"
        />
      </form>
      <Link
        href="/manga/search"
        className="text-sm font-semibold hover:underline md:hidden"
      >
        Browse
      </Link>
    </div>
  );
}
