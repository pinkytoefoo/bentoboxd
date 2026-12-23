export function ShelfLoading({ label }: { label: string }) {
  return (
    <main className="wrap space-y-8 py-8" role="status">
      <p className="sr-only">{label}</p>
      <div
        aria-hidden
        className="h-10 w-48 rounded bg-muted motion-safe:animate-pulse"
      />
      <div aria-hidden className="covers motion-safe:animate-pulse">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i}>
            <div className="book" />
            <div className="mt-3 h-4 w-4/5 rounded bg-muted" />
          </div>
        ))}
      </div>
    </main>
  );
}
