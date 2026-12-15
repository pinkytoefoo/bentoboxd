"use client";

export default function CatalogErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto max-w-5xl space-y-4 px-5 py-16">
      <h1 className="text-2xl font-semibold">Manga unavailable</h1>
      <p className="text-muted-foreground">
        We couldn’t load this page. Please try again shortly.
      </p>
      <button onClick={reset} className="rounded-lg border px-4 py-2">
        Try again
      </button>
    </main>
  );
}
