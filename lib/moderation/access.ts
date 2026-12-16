import { headers } from "next/headers";
import { auth } from "@/lib/auth/auth";
import { isAdminId } from "./policy";
import { isSuspended } from "./suspensions";

export async function getAdmin() {
  const session = await auth.api.getSession({
    headers: await headers(),
    query: { disableCookieCache: true },
  });
  if (
    !session ||
    !isAdminId(session.user.id) ||
    (await isSuspended(session.user.id))
  )
    return null;
  return session.user;
}
