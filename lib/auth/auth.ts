import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/drizzle/db";
import { nextCookies } from "better-auth/next-js";
import { username } from "better-auth/plugins";
import * as schema from "@/drizzle/schema";
import { APIError } from "better-auth/api";
import { isSuspended, suspensionMessage } from "@/lib/moderation/suspensions";

export const auth = betterAuth({
  databaseHooks: {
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
