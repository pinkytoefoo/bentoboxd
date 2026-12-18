import Link from "next/link";
import { headers } from "next/headers";
import { auth } from "@/lib/auth/auth";
import { AccountPanel } from "@/components/account-panel";
import { DeleteConfirmation } from "./delete-confirmation";
export const metadata = {
  title: "Confirm deletion · bentoboxd",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};
export default async function DeleteAccount({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  const valid = typeof token === "string" && /^[a-z0-9]{32}$/.test(token);
  const session = await auth.api.getSession({ headers: await headers() });
  return (
    <AccountPanel title="Delete account" signIn={false}>
      {!valid ? (
        <p className="text-sm text-muted-foreground">
          This deletion link is missing or invalid. Request another from{" "}
          <Link className="underline" href="/account">
            account settings
          </Link>
          .
        </p>
      ) : !session ? (
        <p className="text-sm text-muted-foreground">
          <Link
            href={`/auth/login?returnTo=${encodeURIComponent(`/account/delete?token=${token}`)}`}
            className="underline"
          >
            Sign in to the account you want to delete
          </Link>
          , then return to this link.
        </p>
      ) : (
        <>
          <p className="text-sm">
            Signed in as{" "}
            <span className="font-medium break-all">{session.user.email}</span>.
          </p>
          <p className="text-sm text-muted-foreground">
            This permanently removes your profile, avatar, favorites, bookmarks,
            ratings, and sessions. Comments become anonymous placeholders;
            replies and private moderation evidence remain. This cannot be
            undone.
          </p>
          <DeleteConfirmation token={token!} />
          <Link href="/account" className="text-sm underline">
            Cancel
          </Link>
        </>
      )}
    </AccountPanel>
  );
}
