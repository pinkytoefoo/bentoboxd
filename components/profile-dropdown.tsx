"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CircleUserRound,
  LogOut,
  Settings,
  UserRound,
  Library,
  Shield,
} from "lucide-react";

import { authClient } from "@/lib/auth/auth-client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function ProfileDropdown({
  username,
  admin = false,
}: {
  username: string;
  admin?: boolean;
}) {
  const router = useRouter();

  async function handleLogout() {
    await authClient.signOut({
      fetchOptions: {
        onSuccess: () => {
          router.push("/auth/login");
          router.refresh();
        },
      },
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            aria-label="Open profile menu"
            className="grid size-10 place-items-center rounded-md hover:bg-muted"
          >
            <CircleUserRound className="size-6" />
          </button>
        }
      />

      <DropdownMenuContent className="w-52" align="end">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="truncate normal-case">
            {username}
          </DropdownMenuLabel>
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        <DropdownMenuGroup>
          <DropdownMenuItem render={<Link href="/profile" />}>
            <UserRound className="mr-2 size-4" />
            Profile
          </DropdownMenuItem>

          <DropdownMenuItem render={<Link href="/account" />}>
            <Settings className="mr-2 size-4" />
            Account settings
          </DropdownMenuItem>
          <DropdownMenuItem render={<Link href="/library" />}>
            <Library className="mr-2 size-4" /> Library
          </DropdownMenuItem>
          {admin && (
            <DropdownMenuItem render={<Link href="/admin/moderation" />}>
              <Shield className="mr-2 size-4" /> Moderation
            </DropdownMenuItem>
          )}
        </DropdownMenuGroup>

        <DropdownMenuSeparator />

        <DropdownMenuGroup>
          <DropdownMenuItem
            onClick={handleLogout}
            className="text-destructive focus:text-destructive"
          >
            <LogOut className="mr-2 size-4" />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
