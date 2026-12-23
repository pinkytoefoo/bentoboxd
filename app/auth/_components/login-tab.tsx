"use client";

import { useState } from "react";
import Link from "next/link";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { authClient } from "@/lib/auth/auth-client";

import { cn } from "cn";
import { Button } from "@/components/ui/button";

import {
  Field,
  FieldDescription,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SocialAuthButtons } from "./social-auth-buttons";
import { loginReturnTo } from "@/lib/auth/paths";

const loginSchema = z.object({
  username: z.string().trim().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

type LoginForm = z.infer<typeof loginSchema>;

export function LoginTab({
  className,
  returnTo,
  ...props
}: React.ComponentProps<"div"> & { returnTo?: string }) {
  const [loginError, setLoginError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const form = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form;

  async function handleLogin(values: LoginForm) {
    setLoginError("");

    try {
      const { error } = await authClient.signIn.username({
        username: values.username,
        password: values.password,
        callbackURL: loginReturnTo(returnTo),
      });

      if (error) {
        setLoginError(error.message || "Invalid username or password.");
      }
    } catch {
      setLoginError("Something went wrong. Please try again.");
    }
  }

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <h1 className="page-title text-3xl sm:text-4xl">Sign in</h1>
      <form method="post" onSubmit={handleSubmit(handleLogin)}>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="username">Username</FieldLabel>
            <Input
              id="username"
              type="text"
              spellCheck={false}
              autoComplete="username"
              {...register("username")}
            />
            {errors.username && (
              <p className="text-sm text-destructive">{errors.username.message}</p>
            )}
          </Field>

          <Field>
            <div className="flex items-center justify-between">
              <FieldLabel htmlFor="password">Password</FieldLabel>
              <Link
                href="/forgot-password"
                className="text-sm underline-offset-4 hover:underline"
              >
                Forgot password?
              </Link>
            </div>

            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              {...register("password")}
            />

            {errors.password && (
              <p className="text-sm text-destructive">{errors.password.message}</p>
            )}

            <button
              type="button"
              className="mr-auto py-1 text-sm text-muted-foreground hover:underline"
              onClick={() => setShowPassword((prev) => !prev)}
            >
              {showPassword ? "Hide password" : "Show password"}
            </button>
          </Field>

          <Field>
            <Button
              className="h-11 font-semibold"
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Signing in…" : "Sign in"}
            </Button>

            {loginError && (
              <p role="alert" className="text-sm text-destructive">
                {loginError}
              </p>
            )}

            <FieldDescription className="text-center">
              Don&apos;t have an account?{" "}
              <Link href="/auth" className="underline underline-offset-4">
                Create an account
              </Link>
            </FieldDescription>
            <Link
              href="/verify-email"
              className="text-center text-sm underline"
            >
              Resend verification email
            </Link>
          </Field>
        </FieldGroup>
      </form>

      <SocialAuthButtons callbackURL={loginReturnTo(returnTo)} />
    </div>
  );
}
