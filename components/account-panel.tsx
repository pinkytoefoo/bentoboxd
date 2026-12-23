import Link from "next/link";
export function AccountPanel({
  title,
  children,
  signIn = true,
}: {
  title: string;
  children: React.ReactNode;
  signIn?: boolean;
}) {
  return (
    <main className="mx-auto max-w-md space-y-6 px-6 py-16">
      <h1 className="page-title text-3xl sm:text-4xl">{title}</h1>
      {children}
      {signIn && (
        <Link
          href="/auth/login"
          className="block text-sm text-muted-foreground underline underline-offset-4"
        >
          Sign in
        </Link>
      )}
    </main>
  );
}
