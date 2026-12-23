import Link from "next/link";
export default function AccountDeleted() {
  return (
    <main className="mx-auto max-w-md space-y-4 px-6 py-16">
      <h1 className="page-title text-3xl sm:text-4xl">Account deleted</h1>
      <p className="text-sm text-muted-foreground">
        Your account has been removed and you have been signed out.
      </p>
      <Link href="/manga" className="text-sm underline">
        Browse manga
      </Link>
    </main>
  );
}
