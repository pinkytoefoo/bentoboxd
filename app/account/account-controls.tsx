"use client";
import { useState } from "react";
import { authClient } from "@/lib/auth/auth-client";
export function AccountControls({
  email,
  verified,
}: {
  email: string;
  verified: boolean;
}) {
  const [pending, setPending] = useState(false),
    [message, setMessage] = useState("");
  async function request(kind: "verify" | "reset" | "delete") {
    setPending(true);
    setMessage("");
    try {
      const result =
        kind === "verify"
          ? await authClient.sendVerificationEmail({
              email,
              callbackURL: "/verify-email?verified=1",
            })
          : kind === "reset"
            ? await authClient.requestPasswordReset({
                email,
                redirectTo: "/reset-password",
              })
            : await authClient.deleteUser({ callbackURL: "/account/deleted" });
      setMessage(
        result.error
          ? "The email couldn’t be requested. Wait a minute and try again."
          : "Check your inbox and spam folder for the confirmation link. Allow a minute before requesting another."
      );
    } catch {
      setMessage("The request couldn’t be completed. Please try again.");
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <h2 className="font-medium">Email</h2>
        <p className="text-sm break-all text-muted-foreground">
          {email} · {verified ? "Verified" : "Unverified"}
        </p>
        {!verified && (
          <button
            disabled={pending}
            onClick={() => request("verify")}
            className="rounded-lg border px-3 py-2 text-sm disabled:opacity-50"
          >
            Send verification link
          </button>
        )}
      </section>
      <section className="space-y-3 border-t pt-6">
        <h2 className="font-medium">Password</h2>
        <p className="text-sm text-muted-foreground">
          Set or reset a password using a link sent to your email.
        </p>
        <button
          disabled={pending}
          onClick={() => request("reset")}
          className="rounded-lg border px-3 py-2 text-sm disabled:opacity-50"
        >
          Send reset link
        </button>
      </section>
      <section className="space-y-3 border-t pt-6">
        <h2 className="font-medium">Delete account</h2>
        <p className="text-sm text-muted-foreground">
          Your profile, avatar, favorites, bookmarks, ratings, and sessions will
          be removed. Your review text is removed and comments become anonymous
          placeholders; other people’s replies remain. Private moderation
          evidence is retained.
        </p>
        <p className="text-sm text-muted-foreground">
          We’ll email a confirmation link. Sending the link does not delete your
          account.
        </p>
        <button
          disabled={pending}
          onClick={() => request("delete")}
          className="rounded-lg border px-3 py-2 text-sm text-destructive disabled:opacity-50"
        >
          Send deletion link
        </button>
      </section>
      <p role="status" className="text-sm text-muted-foreground">
        {pending ? "Sending…" : message}
      </p>
    </div>
  );
}
