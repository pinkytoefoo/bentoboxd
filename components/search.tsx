import { Search } from "lucide-react";

export default function SearchBar({ placeholder }: { placeholder: string }) {
  return (
    <form
      action="/manga/search"
      method="get"
      className="relative w-full max-w-xl"
    >
      <label htmlFor="search" className="sr-only">
        Search
      </label>

      <Search className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-muted-foreground transition-colors peer-focus:text-foreground" />

      <input
        id="search"
        type="search"
        placeholder={placeholder}
        name="q"
        maxLength={200}
        className="peer h-14 w-full rounded-2xl border border-border/50 bg-muted/50 pr-5 pl-13 text-base font-medium shadow-sm transition-all duration-200 outline-none placeholder:text-muted-foreground/70 hover:bg-muted/70 hover:shadow-md focus:border-border focus:bg-background focus:shadow-lg focus:ring-4 focus:ring-primary/10"
      />
    </form>
  );
}
