export function loginReturnTo(input: unknown) {
  if (
    typeof input !== "string" ||
    !input.startsWith("/") ||
    input.startsWith("//") ||
    /[\\\r\n]/.test(input)
  )
    return "/manga";
  const url = new URL(input, "https://local.invalid");
  if (/^\/manga\/(?:mangabaka-)?[1-9]\d*$/.test(url.pathname)) {
    const section = ["#rating", "#reviews", "#comments"].includes(url.hash)
      ? url.hash
      : "";
    return url.pathname + section;
  }
  if (url.pathname === "/account") return "/account";
  if (url.pathname === "/library") return "/library";
  if (url.pathname === "/account/delete") {
    const token = url.searchParams.get("token");
    return token && /^[a-z0-9]{32}$/.test(token)
      ? `/account/delete?token=${token}`
      : "/account";
  }
  return "/manga";
}

export function signInHref(returnTo: string) {
  return "/auth/login?" + new URLSearchParams({ returnTo });
}
