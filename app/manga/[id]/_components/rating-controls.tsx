"use client";

import Link from "next/link";
import { useId, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";
import { RatingStars } from "@/components/rating-stars";
import { saveRating } from "../rating-actions";
import styles from "./rating-controls.module.css";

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
  const [sparkle, setSparkle] = useState<number | null>(null);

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
    setSparkle(null);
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
        setSparkle(result.score ?? null);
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

  if (!isSignedIn) {
    return (
      <Link
        href={signInUrl}
        className="flex min-h-(--reader-control-height) items-center justify-center rounded-(--reader-radius) border bg-background px-2 py-2 text-center text-sm font-semibold hover:bg-muted"
      >
        Sign in to rate
      </Link>
    );
  }

  return (
    <div className="w-full max-w-60 space-y-1.5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-medium">Your rating</h2>
        <span className="text-sm text-muted-foreground tabular-nums">
          {score === null ? "" : `${score / 2} / 5`}
        </span>
      </div>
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
            className="pointer-events-none gap-0! [&_svg]:size-7 [&>span]:mx-2.5 [&>span]:size-7 [&>span>svg]:text-muted-foreground"
          />
          <div className="absolute inset-0 grid grid-cols-5">
            {[0, 1, 2, 3, 4].map((star) => (
              <div key={star} className="relative flex">
                {[1, 2].map((half) => {
                  const value = star * 2 + half;
                  return (
                    <label
                      key={value}
                      className={`${styles.target} relative -mt-2 block h-11 w-1/2 cursor-pointer`}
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
                {sparkle !== null && Math.ceil(sparkle / 2) === star + 1 && (
                  <Sparkles
                    aria-hidden="true"
                    size={15}
                    className={styles.sparkle}
                    onAnimationEnd={() => setSparkle(null)}
                  />
                )}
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
        className={message ? "text-sm text-muted-foreground" : "sr-only"}
      >
        {message}
      </p>
    </div>
  );
}
