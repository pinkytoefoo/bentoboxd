import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/auth";
import { AccountControls } from "./account-controls";
export const metadata = {
  title: "Account settings · bentoboxd",
  robots: { index: false, follow: false },
};
export default async function Account() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/auth/login?returnTo=/account");
  return (
    <main className="mx-auto max-w-xl space-y-8 px-6 py-12">
      <header className="space-y-2">
        <h1 className="page-title text-3xl sm:text-4xl">Account settings</h1>
        <Link
          href="/profile?edit=1#edit-profile"
          className="text-sm text-muted-foreground underline"
        >
          Edit profile
        </Link>
      </header>
      <AccountControls
        email={session.user.email}
        verified={session.user.emailVerified}
      />
    </main>
  );
}
