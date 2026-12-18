import Link from "next/link";
import { AccountPanel } from "@/components/account-panel";
import { ResetForm } from "./reset-form";
export const metadata = {
  title: "Choose password · bentoboxd",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};
export default async function ResetPassword({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; error?: string }>;
}) {
  const { token, error } = await searchParams;
  return (
    <AccountPanel title="Choose a new password">
      {typeof token === "string" &&
      /^[a-zA-Z0-9_-]{20,256}$/.test(token) &&
      !error ? (
        <ResetForm token={token} />
      ) : (
        <p className="text-sm text-muted-foreground">
          This reset link is missing, invalid, or expired.{" "}
          <Link href="/forgot-password" className="underline">
            Request a new link
          </Link>
          .
        </p>
      )}
    </AccountPanel>
  );
}
