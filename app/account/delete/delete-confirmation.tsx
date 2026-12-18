"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/auth-client";
export function DeleteConfirmation({ token }: { token: string }) {
  const [confirmation, setConfirmation] = useState(""),
    [pending, setPending] = useState(false),
    [message, setMessage] = useState("");
  const router = useRouter();
  return (
    <form
      className="space-y-4"
      onSubmit={async (event) => {
        event.preventDefault();
        if (confirmation !== "DELETE") return;
        setPending(true);
        setMessage("");
        try {
          const result = await authClient.deleteUser({ token });
          if (result.error)
            setMessage(
              "This link is invalid or expired, or belongs to another account. Request a new link from account settings."
            );
          else {
            router.replace("/account/deleted");
            router.refresh();
          }
        } catch {
          setMessage("Your account couldn’t be deleted. Please try again.");
        } finally {
          setPending(false);
        }
      }}
    >
      <label className="block space-y-2 text-sm">
        <span>Type DELETE to confirm</span>
        <input
          aria-label="Type DELETE to confirm"
          value={confirmation}
          onChange={(e) => setConfirmation(e.target.value)}
          disabled={pending}
          autoComplete="off"
          required
          className="w-full rounded-lg border bg-background px-3 py-2"
        />
      </label>
      <button
        disabled={pending || confirmation !== "DELETE"}
        className="rounded-lg bg-destructive px-4 py-2 text-sm text-white disabled:opacity-50"
      >
        {pending ? "Deleting…" : "Permanently delete account"}
      </button>
      <p role="status" className="text-sm text-muted-foreground">
        {message}
      </p>
    </form>
  );
}
