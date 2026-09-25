'use client';

import { Search } from 'lucide-react';

export default function SearchBar({
  placeholder,
}: {
  placeholder: string;
}) {
  function handleSearch(term: string) {
    console.log(term);
  }

  return (
    <div className="relative w-full max-w-md">
      <label htmlFor="search" className="sr-only">
        Search
      </label>

      <Search
        className="pointer-events-none absolute left-3.5 top-1/2 size-[18px] -translate-y-1/2 text-muted-foreground transition-colors peer-focus:text-foreground"
      />

      <input
        id="search"
        type="search"
        placeholder={placeholder}
        onChange={(e) => handleSearch(e.target.value)}
        className="
          peer h-10 w-full rounded-full
          border border-border/60
          bg-muted/40
          pl-10 pr-4
          text-sm
          outline-none
          transition-all
          placeholder:text-muted-foreground
          hover:bg-muted/60
          focus:border-border
          focus:bg-background
          focus:ring-2
          focus:ring-primary/10
        "
      />
    </div>
  );
}
