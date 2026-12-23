import { auth } from "@/lib/auth/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ProfileDashboard } from "./profile-dashboard";
import { reviewCursor, type ReviewParams } from "@/lib/reviews/pagination";

export default async function Profile({
  searchParams,
}: {
  searchParams: Promise<ReviewParams>;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    redirect("/auth/login");
  }

  const query = await searchParams;
  const ratingsPage =
    typeof query.ratingsPage === "string" ? query.ratingsPage : undefined;
  const page = Math.min(
    10000,
    Math.max(1, Number.parseInt(ratingsPage ?? "1", 10) || 1)
  );
  return (
    <ProfileDashboard
      name={session.user.displayUsername ?? session.user.name ?? "reader"}
      editing={query.edit === "1"}
      ratingsPage={page}
      reviewCursor={reviewCursor(query)}
    />
  );
}
