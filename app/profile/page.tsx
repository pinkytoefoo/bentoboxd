import { auth } from "@/lib/auth/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ProfileDashboard } from "./profile-dashboard";

export default async function Profile({
  searchParams,
}: {
  searchParams: Promise<{ ratingsPage?: string }>;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    redirect("/auth/login");
  }

  const { ratingsPage } = await searchParams;
  const page = Math.min(
    10000,
    Math.max(1, Number.parseInt(ratingsPage ?? "1", 10) || 1)
  );
  return (
    <ProfileDashboard
      name={session.user.displayUsername ?? session.user.name ?? "reader"}
      ratingsPage={page}
    />
  );
}
