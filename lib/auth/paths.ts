export function loginReturnTo(input: unknown) {
  if (
    typeof input !== "string" ||
    !input.startsWith("/") ||
    input.startsWith("//") ||
    /[\\\r\n]/.test(input)
  )
    return "/manga";
  const url = new URL(input, "https://local.invalid");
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
