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

const actionClass =
  "flex min-h-(--reader-control-height) w-full items-center justify-center gap-2 rounded-(--reader-radius) bg-primary px-2 py-2 text-center text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60";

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
      <Link href={signInUrl} className={actionClass}>
        <BookmarkPlus aria-hidden="true" className="size-4 shrink-0" />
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
        className={actionClass}
      >
        <BookmarkPlus aria-hidden="true" className="size-4 shrink-0" />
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
        className="min-h-(--reader-control-height) w-full rounded-(--reader-radius) border bg-background px-3 py-2 text-sm"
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
        className="py-1 text-sm text-muted-foreground underline underline-offset-4"
      >
        Remove from library
      </button>
    </div>
  );
}
