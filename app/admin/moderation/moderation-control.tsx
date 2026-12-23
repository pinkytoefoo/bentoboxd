"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { moderate } from "./actions";
import type { ModerationInput } from "@/lib/moderation/policy";

export function ModerationControl({
  action,
  id,
  label,
}: {
  action: ModerationInput["action"];
  id: string;
  label: string;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <div className="space-y-2">
      {!open ? (
        <button
          type="button"
          className="rounded-md border px-3 py-1.5 text-sm hover:bg-muted"
          onClick={() => {
            setOpen(true);
            setMessage("");
          }}
        >
          {label}
        </button>
      ) : (
        <form
          className="space-y-2 rounded-lg border p-3"
          aria-label={label}
          onSubmit={(event) => {
            event.preventDefault();
            start(async () => {
              try {
                const result = await moderate({ action, id, reason });
                if (result.error) setMessage(result.error);
                else {
                  setOpen(false);
                  setReason("");
                  setMessage(result.message ?? "Saved.");
                  router.refresh();
                }
              } catch {
                setMessage("The action couldn’t be saved. Please try again.");
              }
            });
          }}
        >
          <label className="block space-y-1 text-sm">
            <span>Reason for {label.toLowerCase()}</span>
            <input
              aria-label={`Reason for ${label.toLowerCase()}`}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              maxLength={500}
              required
              disabled={pending}
              className="block w-full rounded-md border bg-background px-3 py-2 text-sm"
            />
          </label>
          {action === "hide" && (
            <p className="text-sm text-muted-foreground">
              The text will be cleared. Replies and report evidence remain.
            </p>
          )}
          {action === "suspend" && (
            <p className="text-sm text-muted-foreground">
              Ends current sessions and blocks sign-in and app changes until
              restored.
            </p>
          )}
          <div className="flex gap-3 text-sm">
            <button
              type="submit"
              disabled={pending || !reason.trim()}
              className="rounded-md bg-primary px-3 py-2 text-primary-foreground disabled:opacity-50"
            >
              {pending ? "Saving…" : `Confirm ${label.toLowerCase()}`}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => setOpen(false)}
            >
              Cancel
            </button>
          </div>
        </form>
      )}
      <p role="status" className="text-sm text-muted-foreground">
        {message}
      </p>
    </div>
  );
}
