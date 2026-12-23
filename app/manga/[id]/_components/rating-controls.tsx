"use client";

import Link from "next/link";
import { useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { RatingStars } from "@/components/rating-stars";
import { saveRating } from "../rating-actions";

export function RatingControls({
  reference,
  initialScore,
  isSignedIn,
  signInUrl,
}: {
  reference: string;
  initialScore: number | null;
  isSignedIn: boolean;
  signInUrl: string;
}) {
  const group = useId();
  const router = useRouter();
  const [score, setScore] = useState(initialScore);
  const [serverScore, setServerScore] = useState(initialScore);
  const firstInput = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<number | null>(null);
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState("");

  // Refreshes can bring a score changed in another tab without remounting this control.
  if (serverScore !== initialScore) {
    setServerScore(initialScore);
    setScore(initialScore);
  }

  function update(next: number | null) {
    if (pending || score === next) return;
    const previousScore = score;
    setScore(next);
    setPreview(null);
    startTransition(async () => {
      setMessage("");
      try {
        const result = await saveRating({ reference, score: next });
        if (result.error) {
          setScore(previousScore);
          setMessage(result.error);
          toast.error(result.error);
          return;
        }
        setScore(result.score ?? null);
        setMessage(next === null ? "Rating removed." : "Rating saved.");
        if (next === null) {
          firstInput.current?.focus();
          // Keep keyboard focus, but don't show a half-star hover preview after removal.
          setPreview(null);
        }
        router.refresh();
      } catch {
        setScore(previousScore);
        setMessage("Your rating couldn’t be saved. Please try again.");
      }
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium">Your rating</h2>
        <span className="text-sm text-muted-foreground tabular-nums">
          {score === null ? "" : `${score / 2} / 5`}
        </span>
      </div>
      {isSignedIn ? (
        <>
          <fieldset aria-busy={pending} className="space-y-2">
            <legend className="sr-only">
              Rate this manga from half a star to five stars
            </legend>
            <div
              className="relative inline-flex"
              onMouseLeave={() => setPreview(null)}
            >
              <RatingStars
                value={((pending ? score : (preview ?? score)) ?? 0) / 2}
                className="pointer-events-none gap-2 [&_svg]:size-8 [&>span]:size-8"
              />
              <div className="absolute inset-0 grid grid-cols-5 gap-2">
                {[0, 1, 2, 3, 4].map((star) => (
                  <div key={star} className="relative flex">
                    {[1, 2].map((half) => {
                      const value = star * 2 + half;
                      return (
                        <label
                          key={value}
                          className="relative -mt-1 block h-10 w-1/2 cursor-pointer rounded-sm focus-within:ring-2 focus-within:ring-primary"
                          onMouseEnter={() => !pending && setPreview(value)}
                        >
                          <input
                            className="absolute inset-0 size-full cursor-pointer normal-case opacity-0 placeholder:lowercase"
                            type="radio"
                            ref={value === 1 ? firstInput : undefined}
                            name={group}
                            value={value}
                            checked={score === value}
                            aria-disabled={pending}
                            onClick={(event) => {
                              if (pending) event.preventDefault();
                            }}
                            onKeyDown={(event) => {
                              if (
                                pending &&
                                [
                                  "ArrowLeft",
                                  "ArrowRight",
                                  "ArrowUp",
                                  "ArrowDown",
                                  " ",
                                  "Home",
                                  "End",
                                ].includes(event.key)
                              )
                                event.preventDefault();
                            }}
                            onChange={() => update(value)}
                            onFocus={() => setPreview(value)}
                            onBlur={() => setPreview(null)}
                            aria-label={`${value / 2} ${value === 2 ? "star" : "stars"}`}
                          />
                        </label>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </fieldset>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
            <span>
              {pending
                ? "Saving…"
                : preview !== null
                  ? `${preview / 2} stars`
                  : null}
            </span>
            {score !== null && (
              <button
                type="button"
                onClick={() => update(null)}
                disabled={pending}
                className="underline underline-offset-4 disabled:opacity-50"
              >
                Remove rating
              </button>
            )}
          </div>
          <p
            role="status"
            aria-live="polite"
            className="text-sm text-muted-foreground"
          >
            {message}
          </p>
        </>
      ) : (
        <Link
          href={signInUrl}
          className="block rounded-lg border px-3 py-2 text-center text-sm hover:bg-muted"
        >
          Sign in to rate
        </Link>
      )}
    </div>
  );
}
