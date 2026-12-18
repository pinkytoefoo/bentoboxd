import { AccountPanel } from "@/components/account-panel";
import { EmailRequestForm } from "@/app/auth/_components/email-request-form";
export const metadata = {
  title: "Verify email · bentoboxd",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};
export default async function VerifyEmail({
  searchParams,
}: {
  searchParams: Promise<{ verified?: string; sent?: string; error?: string }>;
}) {
  const params = await searchParams;
  return (
    <AccountPanel
      title={
        params.verified && !params.error
          ? "Email verified"
          : "Verify your email"
      }
    >
      {params.verified && !params.error ? (
        <p className="text-sm text-muted-foreground">
          Your email is confirmed. You can now sign in.
        </p>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            {params.error
              ? "This verification link is invalid or expired. Request a new link below."
              : params.sent
                ? "Check your inbox for a verification link before signing in. You can request another below."
                : "Enter your email to receive a verification link."}
          </p>
          <EmailRequestForm kind="verify" />
        </>
      )}
    </AccountPanel>
  );
}
