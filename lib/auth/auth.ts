import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/drizzle/db";
import { nextCookies } from "better-auth/next-js";
import { username } from "better-auth/plugins";
import * as schema from "@/drizzle/schema";
import { APIError } from "better-auth/api";
import { isSuspended, suspensionMessage } from "@/lib/moderation/suspensions";
import { sendAccountEmail } from "./account-email";
import { eq } from "drizzle-orm";
import { discordAvatar } from "@/lib/profiles/validation";

export const auth = betterAuth({
  // Profile editing uses the app's own validated action. Account deletion
  // completes through the token-bearing POST, which invokes the callback internally.
  disabledPaths: ["/update-user", "/delete-user/callback"],
  databaseHooks: {
    user: {
      create: {
        before: async (user) => ({
          data: { ...user, image: discordAvatar(user.image) },
        }),
      },
    },
    session: {
      create: {
        before: async (session) => {
          if (await isSuspended(session.userId))
            throw new APIError("FORBIDDEN", { message: suspensionMessage });
        },
      },
    },
  },
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
    transaction: true,
  }),
  socialProviders: {
    discord: {
      clientId: process.env.DISCORD_CLIENT_ID!,
      clientSecret: process.env.DISCORD_CLIENT_SECRET,
      mapProfileToUser: (profile) => {
        return {
          username: profile.global_name ?? profile.username,
        };
      },
    },
  },
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true,
    autoSignIn: false,
    resetPasswordTokenExpiresIn: 1800,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, token }) =>
      sendAccountEmail("reset", user, token),
  },
  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: false,
    autoSignInAfterVerification: false,
    expiresIn: 3600,
    sendVerificationEmail: async ({ user, token }) =>
      sendAccountEmail("verify", user, token),
  },
  user: {
    deleteUser: {
      enabled: true,
      deleteTokenExpiresIn: 1800,
      sendDeleteAccountVerification: async ({ user, token }) =>
        sendAccountEmail("delete", user, token),
      beforeDelete: async (user) => {
        // Better Auth has already checked the session and email token. One DELETE
        // atomically cascades credentials/sessions/profile/ratings and runs the
        // comment cleanup trigger. Its subsequent internal cleanup is idempotent.
        try {
          await db.delete(schema.user).where(eq(schema.user.id, user.id));
        } catch {
          console.error("Account deletion failed");
          throw new APIError("INTERNAL_SERVER_ERROR", {
            message:
              "Account deletion couldn’t be completed. Request a new confirmation link.",
          });
        }
      },
    },
  },
  rateLimit: {
    enabled: true,
    storage: "database",
    window: 60,
    max: 100,
    customRules: {
      "/sign-up/email": { window: 60, max: 3 },
      "/request-password-reset": { window: 60, max: 3 },
      "/send-verification-email": { window: 60, max: 3 },
      "/delete-user": { window: 60, max: 3 },
      "/reset-password": { window: 60, max: 5 },
      "/sign-in/username": { window: 60, max: 10 },
    },
  },
  session: {
    cookieCache: {
      // Always check the session store so account suspensions/revocation take
      // effect on auth endpoints as well as our own guarded server actions.
      enabled: false,
    },
  },
  plugins: [nextCookies(), username()],
});
