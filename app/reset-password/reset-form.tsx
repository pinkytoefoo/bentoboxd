"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/auth-client";
export function ResetForm({ token }: { token: string }) {
  const router = useRouter();
  const [password, setPassword] = useState(""),
    [confirmation, setConfirmation] = useState(""),
    [pending, setPending] = useState(false),
    [message, setMessage] = useState(""),
    [done, setDone] = useState(false);
  if (done)
    return (
      <p role="status" className="text-sm">
        Password updated. Your previous sessions have been signed out. Sign in
        with your new password.
      </p>
    );
  return (
    <form
      className="space-y-4"
      onSubmit={async (event) => {
        event.preventDefault();
        setMessage("");
        if (password !== confirmation) {
          setMessage("Passwords must match.");
          return;
        }
        setPending(true);
        try {
          const result = await authClient.resetPassword({
            token,
            newPassword: password,
          });
          if (result.error)
            setMessage(
              "This link is invalid or expired. Request another reset link."
            );
          else {
            setPassword("");
            setConfirmation("");
            setDone(true);
            router.refresh();
          }
        } catch {
          setMessage("Your password couldn’t be reset. Please try again.");
        } finally {
          setPending(false);
        }
      }}
    >
      <fieldset disabled={pending} className="space-y-4">
        <label className="block space-y-2 text-sm">
          <span>New password</span>
          <input
            aria-label="New password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            maxLength={128}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border bg-background px-3 py-2"
          />
        </label>
        <label className="block space-y-2 text-sm">
          <span>Confirm password</span>
          <input
            aria-label="Confirm password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            maxLength={128}
            value={confirmation}
            onChange={(e) => setConfirmation(e.target.value)}
            className="w-full rounded-lg border bg-background px-3 py-2"
          />
        </label>
        <p className="text-sm text-muted-foreground">Use 8–128 characters.</p>
        <button
          disabled={pending}
          className="rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground disabled:opacity-50"
        >
          {pending ? "Saving…" : "Save password"}
        </button>
      </fieldset>
      <p role="status" className="text-sm text-muted-foreground">
        {message}
      </p>
      <Link href="/forgot-password" className="text-sm underline">
        Request a new link
      </Link>
    </form>
  );
}
