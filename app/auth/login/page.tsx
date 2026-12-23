import type { Metadata } from "next";
import { LoginTab } from "../_components/login-tab";

export const metadata: Metadata = {
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

export default async function Auth({
  searchParams,
}: {
  searchParams: Promise<{ returnTo?: string }>;
}) {
  const { returnTo } = await searchParams;
  return (
    <main className="mx-auto max-w-md px-6 py-12">
      <LoginTab returnTo={returnTo} />
    </main>
  );
}
