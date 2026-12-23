"use client";

import { useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { BookmarkPlus } from "lucide-react";
import { setStash, removeFromStash } from "../actions";
import type { StashStatus } from "@/drizzle/schemas/manga";
import { toast } from "sonner";

import { statusLabels } from "@/lib/library/validation";
import { STASH_STATUS } from "@/drizzle/schemas/manga";

type Props = {
  mangaId: string;
  initialStatus: StashStatus | null;
  isSignedIn: boolean;
  signInUrl: string;
};

export function StashButton({
  mangaId,
  initialStatus,
  isSignedIn,
  signInUrl,
}: Props) {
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
            status
              ? `Status updated to ${statusLabels[next].toLowerCase()}`
              : "Added to your library"
          );
        } else {
          const result = await removeFromStash(mangaId);
          if (result.error) throw new Error(result.error);
          toast.success("Removed from your library");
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
      <Link
        href={signInUrl}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
      >
        <BookmarkPlus className="h-4 w-4" />
        Sign in to save
      </Link>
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
        Add to library
      </button>
    );
  }

  return (
    <div className="space-y-2">
      <label htmlFor="reading-status" className="text-sm font-medium">
        Reading status
      </label>
      <select
        value={status}
        disabled={isPending}
        onChange={(e) => update(e.target.value as StashStatus)}
        className="w-full rounded-lg border border-border bg-background/70 px-3 py-2 text-sm"
        id="reading-status"
      >
        {STASH_STATUS.map((value) => (
          <option key={value} value={value}>
            {statusLabels[value].toLowerCase()}
          </option>
        ))}
      </select>
      <button
        type="button"
        disabled={isPending}
        onClick={() => update(null)}
        className="w-full text-sm text-muted-foreground underline-offset-4 hover:underline"
      >
        Remove from library
      </button>
    </div>
  );
}
