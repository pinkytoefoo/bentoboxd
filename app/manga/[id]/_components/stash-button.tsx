"use client";

import { useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";
import { BookmarkPlus, BookmarkCheck } from "lucide-react";
import { setStash, removeFromStash } from "../actions";
import type { StashStatus } from "@/drizzle/schemas/manga";
import { toast } from "sonner";

const LABELS: Record<StashStatus, string> = {
  reading: "reading",
  completed: "completed",
  planned: "planned",
  dropped: "dropped",
};

type Props = {
  mangaId: string;
  initialStatus: StashStatus | null;
  isSignedIn: boolean;
};

export function StashButton({ mangaId, initialStatus, isSignedIn }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [status, setOptimistic] = useOptimistic<
    StashStatus | null,
    StashStatus | null
  >(initialStatus, (_, next) => next);

  function update(next: StashStatus | null) {
    startTransition(async () => {
      setOptimistic(next);

      try {
        if (next) {
          const result = await setStash({ mangaId, status: next });
          if (result.error) throw new Error(result.error);

          toast.success(
            status ? `Status updated to ${next}` : "Added to your stash"
          );
        } else {
          const result = await removeFromStash(mangaId);
          if (result.error) throw new Error(result.error);
          toast.success("Removed from your stash");
        }
        router.refresh();
      } catch (error) {
        console.error("Failed to update stash:", error);
        toast.error("Something went wrong. Please try again.");
      }
    });
  }

  if (!isSignedIn) {
    return (
      <button
        type="button"
        onClick={() => router.push("/auth/login")}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
      >
        <BookmarkPlus className="h-4 w-4" />
        Sign in to stash
      </button>
    );
  }

  if (!status) {
    return (
      <button
        type="button"
        disabled={isPending}
        onClick={() => update("planned")}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60"
      >
        <BookmarkPlus className="h-4 w-4" />
        Add to Stash
      </button>
    );
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-center gap-2 rounded-lg border border-primary/40 bg-primary/10 px-4 py-3 text-sm font-semibold text-primary">
        <BookmarkCheck className="h-4 w-4" />
        In your stash
      </div>
      <select
        value={status}
        disabled={isPending}
        onChange={(e) => update(e.target.value as StashStatus)}
        className="w-full rounded-lg border border-border bg-background/70 px-3 py-2 text-sm"
        aria-label="Reading status"
      >
        {Object.entries(LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      <button
        type="button"
        disabled={isPending}
        onClick={() => update(null)}
        className="w-full text-xs text-muted-foreground underline-offset-4 hover:underline"
      >
        Remove from stash
      </button>
    </div>
  );
}
