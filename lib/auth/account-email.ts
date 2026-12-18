import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import nodemailer from "nodemailer";
import { sql } from "drizzle-orm";
import { db } from "@/drizzle/db";

type Kind = "verify" | "reset" | "delete";
export function accountLink(
  kind: Kind,
  token: string,
  baseUrl = process.env.BETTER_AUTH_URL!
) {
  const base = new URL(baseUrl);
  if (!["http:", "https:"].includes(base.protocol))
    throw new Error("Invalid auth URL");
  if (kind === "verify") {
    const link = new URL("/api/auth/verify-email", base);
    link.searchParams.set("token", token);
    link.searchParams.set(
      "callbackURL",
      new URL("/verify-email?verified=1", base).href
    );
    return link.href;
  }
  const link = new URL(
    kind === "reset" ? "/reset-password" : "/account/delete",
    base
  );
  link.searchParams.set("token", token);
  return link.href;
}

export function emailTransport(env = process.env) {
  const mode =
    env.ACCOUNT_EMAIL_TRANSPORT ??
    (env.NODE_ENV === "production" ? "smtp" : "outbox");
  if (mode === "outbox") {
    const url = new URL(env.BETTER_AUTH_URL ?? "http://localhost:3000");
    if (
      env.NODE_ENV === "production" ||
      !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
    )
      throw new Error(
        "Local email outbox is only available in local development"
      );
    return { mode: "outbox" as const };
  }
  if (mode !== "smtp" || !env.SMTP_HOST || !env.SMTP_FROM)
    throw new Error("Configure SMTP_HOST and SMTP_FROM for account emails");
  const port = Number(env.SMTP_PORT ?? 587);
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw new Error("Invalid SMTP_PORT");
  if (!!env.SMTP_USER !== !!env.SMTP_PASS)
    throw new Error("Configure both SMTP_USER and SMTP_PASS");
  return {
    mode: "smtp" as const,
    from: env.SMTP_FROM,
    options: {
      host: env.SMTP_HOST,
      port,
      secure: env.SMTP_SECURE === "true" || port === 465,
      requireTLS: port !== 465 && env.SMTP_SECURE !== "true",
      auth: env.SMTP_USER
        ? { user: env.SMTP_USER, pass: env.SMTP_PASS! }
        : undefined,
      connectionTimeout: 10000,
      socketTimeout: 15000,
      logger: false as const,
      debug: false,
    },
  };
}

const copy: Record<Kind, { subject: string; intro: string }> = {
  verify: {
    subject: "Verify your bentoboxd email",
    intro: "Confirm your email address. This link expires in one hour.",
  },
  reset: {
    subject: "Reset your bentoboxd password",
    intro:
      "Choose a new password. This link expires in 30 minutes. Your existing sessions will be signed out.",
  },
  delete: {
    subject: "Confirm your bentoboxd account deletion",
    intro:
      "Open this link and confirm to permanently delete your account. The link alone does not delete anything. It expires in 30 minutes and requires you to sign in to the same account.",
  },
};
export async function sendAccountEmail(
  kind: Kind,
  user: { id: string; email: string },
  token: string
) {
  const transport = emailTransport();
  // The recipient comes from Better Auth, never from an arbitrary form field.
  const reserved = await db.execute(
    sql`insert into account_email_limit(user_id,kind) values(${user.id},${kind}) on conflict(user_id,kind) do update set sent_at=now() where account_email_limit.sent_at<now()-interval '1 minute' returning sent_at`
  );
  if (!reserved.rows.length) return;
  const url = accountLink(kind, token);
  const mail = {
    to: user.email,
    subject: copy[kind].subject,
    text: `${copy[kind].intro}\n\n${url}\n\nIf you did not request this, you can ignore this email.`,
  };
  try {
    if (transport.mode === "outbox") {
      const directory = path.join(process.cwd(), ".dev-mail");
      await mkdir(directory, { recursive: true, mode: 0o700 });
      await writeFile(
        path.join(directory, `${randomUUID()}.json`),
        JSON.stringify({ kind, ...mail, url }),
        { flag: "wx", mode: 0o600 }
      );
    } else
      await nodemailer
        .createTransport(transport.options)
        .sendMail({ from: transport.from, ...mail });
  } catch {
    console.error("Account email delivery failed");
    throw new Error(
      "Account email delivery is unavailable. Please try again later."
    );
  }
}
