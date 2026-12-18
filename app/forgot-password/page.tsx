import { AccountPanel } from "@/components/account-panel";
import { EmailRequestForm } from "@/app/auth/_components/email-request-form";
export const metadata = {
  title: "Reset password · bentoboxd",
  robots: { index: false, follow: false },
};
export default function ForgotPassword() {
  return (
    <AccountPanel title="Reset password">
      <p className="text-sm text-muted-foreground">
        Enter your account email. We’ll send a link to choose a new password.
      </p>
      <EmailRequestForm kind="reset" />
    </AccountPanel>
  );
}
