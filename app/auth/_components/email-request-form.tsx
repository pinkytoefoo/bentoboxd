"use client";
import { useState } from "react";
import { authClient } from "@/lib/auth/auth-client";
export function EmailRequestForm({
  kind,
  initialEmail = "",
}: {
  kind: "verify" | "reset";
  initialEmail?: string;
}) {
  const [email, setEmail] = useState(initialEmail),
    [pending, setPending] = useState(false),
    [message, setMessage] = useState("");
  return (
    <form
      className="space-y-4"
      onSubmit={async (event) => {
        event.preventDefault();
        setPending(true);
        setMessage("");
        try {
          const result =
            kind === "verify"
              ? await authClient.sendVerificationEmail({
                  email,
                  callbackURL: "/verify-email?verified=1",
                })
              : await authClient.requestPasswordReset({
                  email,
                  redirectTo: "/reset-password",
                });
          setMessage(
            result.error
              ? "The email couldn’t be requested. Wait a minute and try again."
              : "If an eligible account exists, a link has been sent. Check your inbox and spam folder. Allow a minute before requesting another."
          );
        } catch {
          setMessage("The email couldn’t be requested. Please try again.");
        } finally {
          setPending(false);
        }
      }}
    >
      <label className="block space-y-2 text-sm">
        <span>Email</span>
        <input
          aria-label="Email"
          type="email"
          autoComplete="email"
          maxLength={254}
          required
          value={email}
          disabled={pending}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full rounded-lg border bg-background px-3 py-2"
        />
      </label>
      <button
        disabled={pending}
        className="rounded-lg bg-primary px-4 py-2 text-sm text-primary-foreground disabled:opacity-50"
      >
        {pending
          ? "Sending…"
          : kind === "verify"
            ? "Send verification link"
            : "Send reset link"}
      </button>
      <p role="status" className="text-sm text-muted-foreground">
        {message}
      </p>
    </form>
  );
}
