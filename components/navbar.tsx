import Link from "next/link";
import SearchBar from "./search";
import { headers } from "next/headers";
import { auth } from "@/lib/auth/auth";
import ProfileDropdown from "./profile-dropdown";
import { isAdminId } from "@/lib/moderation/policy";

export default async function Navbar() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  return (
    <nav
      aria-label="Main"
      className="wrap flex flex-wrap items-center justify-between gap-x-1 gap-y-3 py-4 sm:flex-nowrap sm:gap-6 sm:py-6"
    >
      <Link
        href="/"
        translate="no"
        className="inline-flex items-center gap-2 text-xl font-black tracking-[-.055em] sm:text-[1.65rem]"
      >
        <svg
          aria-hidden="true"
          width="29"
          height="26"
          viewBox="0 0 29 26"
          fill="currentColor"
          className="hidden text-primary min-[360px]:block"
        >
          <rect x="1" y="1" width="11" height="24" rx="3" />
          <rect x="15" y="1" width="13" height="10" rx="3" />
          <path d="M18 14h10v8a3 3 0 0 1-3 3H15v-8a3 3 0 0 1 3-3Z" />
        </svg>
        bentoboxd
      </Link>
      <Link
        href="/manga/search"
        className="hidden font-medium underline-offset-4 hover:underline md:mr-auto md:block"
      >
        Browse
      </Link>
      <SearchBar placeholder="Search manga" />
      <div className="flex items-center gap-2 text-sm font-semibold sm:gap-5">
        {session ? (
          <>
            <Link
              className="underline-offset-4 hover:underline"
              href="/library"
            >
              Library
            </Link>
            <ProfileDropdown
              username={session.user.displayUsername ?? session.user.name}
              admin={isAdminId(session.user.id)}
            />
          </>
        ) : (
          <>
            <Link
              className="underline-offset-4 hover:underline"
              href="/auth/login"
            >
              Sign in
            </Link>
            <Link className="action px-2.5 sm:px-5" href="/auth">
              Sign up
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}
