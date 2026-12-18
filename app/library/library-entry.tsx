"use client";
import Image from "next/image";
import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { STASH_STATUS, type StashStatus } from "@/drizzle/schemas/manga";
import { statusLabels } from "@/lib/library/validation";
import { updateLibrary } from "./actions";

export function LibraryEntry({
  entry,
}: {
  entry: { id: number; title: string; cover: string; status: StashStatus };
}) {
  const [pending, start] = useTransition(),
    [error, setError] = useState(""),
    [removing, setRemoving] = useState(false);
  const router = useRouter();
  function update(status: StashStatus | null) {
    setError("");
    start(async () => {
      try {
        const result = await updateLibrary({ mangaId: entry.id, status });
        if (result.error) setError(result.error);
        else {
          setRemoving(false);
          router.refresh();
        }
      } catch {
        setError("Your library couldn’t be updated. Please try again.");
      }
    });
  }
  return (
    <article id={`library-${entry.id}`} className="flex gap-4 py-5">
      <Link
        href={`/manga/${entry.id}`}
        className="relative h-24 w-16 shrink-0 overflow-hidden rounded-md bg-muted"
      >
        <Image
          src={entry.cover || "/placeholder-manga.svg"}
          alt={`${entry.title} cover`}
          fill
          sizes="64px"
          className="object-cover"
        />
      </Link>
      <div className="min-w-0 flex-1 space-y-3">
        <Link
          href={`/manga/${entry.id}`}
          className="line-clamp-2 text-sm font-medium hover:underline"
        >
          {entry.title}
        </Link>
        <div className="flex flex-wrap items-center gap-4">
          <select
            aria-label={`Reading status for ${entry.title}`}
            value={entry.status}
            disabled={pending}
            onChange={(event) => update(event.target.value as StashStatus)}
            className="max-w-full rounded-md border bg-background px-2 py-1.5 text-xs disabled:opacity-50"
          >
            {STASH_STATUS.map((status) => (
              <option key={status} value={status}>
                {statusLabels[status]}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={pending}
            className="text-xs text-muted-foreground hover:underline disabled:opacity-50"
            onClick={() => setRemoving(true)}
          >
            Remove
          </button>
          {pending && (
            <span className="text-xs text-muted-foreground">Saving…</span>
          )}
        </div>
        {removing && (
          <div className="flex flex-wrap items-center gap-3 rounded-md border p-3 text-xs">
            <span>
              Remove from your library? Your rating and favorites will stay.
            </span>
            <button
              type="button"
              disabled={pending}
              onClick={() => update(null)}
              className="text-destructive underline disabled:opacity-50"
            >
              Remove entry
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => setRemoving(false)}
            >
              Cancel
            </button>
          </div>
        )}
        <p role="status" className="text-xs text-destructive">
          {error}
        </p>
      </div>
    </article>
  );
}
