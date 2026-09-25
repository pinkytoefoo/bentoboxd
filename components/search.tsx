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
    <div className="relative w-full max-w-xl">
      <label htmlFor="search" className="sr-only">
        Search
      </label>

      <Search
        className="
          pointer-events-none
          absolute left-5 top-1/2
          size-5 -translate-y-1/2
          text-muted-foreground
          transition-colors
          peer-focus:text-foreground
        "
      />

      <input
        id="search"
        type="search"
        placeholder={placeholder}
        onChange={(e) => handleSearch(e.target.value)}
        className="
          peer
          h-14 w-full
          rounded-2xl
          border border-border/50
          bg-muted/50
          pl-13 pr-5
          text-base
          font-medium
          shadow-sm
          outline-none

          placeholder:text-muted-foreground/70

          transition-all duration-200

          hover:bg-muted/70
          hover:shadow-md

          focus:border-border
          focus:bg-background
          focus:shadow-lg
          focus:ring-4
          focus:ring-primary/10
        "
      />
    </div>
  );
}
