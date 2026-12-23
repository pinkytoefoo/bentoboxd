"use client";
export default function LibraryError({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto max-w-4xl space-y-4 px-5 py-10">
      <h1 className="page-title text-3xl sm:text-4xl">Library unavailable</h1>
      <p className="text-sm text-muted-foreground">
        We couldn’t load your saved manga. Please try again.
      </p>
      <button onClick={reset} className="rounded-lg border px-3 py-2 text-sm">
        Try again
      </button>
    </main>
  );
}
