"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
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

const signupSchema = z.object({
  username: z.string().trim().min(1, "Username is required"),
  email: z.email("Please enter a valid email").min(1),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128),
});

type SignupForm = z.infer<typeof signupSchema>;

export function SignupTab({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const router = useRouter();
  const [signupError, setSignupError] = useState("");

  const form = useForm<SignupForm>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      username: "",
      email: "",
      password: "",
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form;

  async function handleSignup(values: SignupForm) {
    setSignupError("");

    try {
      const { error } = await authClient.signUp.email({
        email: values.email,
        username: values.username,
        name: values.username,
        password: values.password,
        callbackURL: "/verify-email?verified=1",
      });

      if (error) {
        setSignupError(error.message!);
        return;
      }
      router.replace("/verify-email?sent=1");
    } catch {
      setSignupError("Something went wrong. Please try again.");
    }
  }

  return (
    <div className={cn("flex flex-col gap-6", className)} {...props}>
      <h1 className="page-title text-3xl sm:text-4xl">Create account</h1>
      <form method="post" onSubmit={handleSubmit(handleSignup)}>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="email">Email</FieldLabel>
            <Input
              id="email"
              type="email"
              placeholder="you@email.com"
              autoComplete="email"
              {...register("email")}
            />
            {errors.email && (
              <p className="text-sm text-destructive">{errors.email.message}</p>
            )}
          </Field>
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
            <FieldLabel htmlFor="password">Password</FieldLabel>
            <Input
              id="password"

              type="password"
              autoComplete="new-password"
              {...register("password")}
            />
            {errors.password && (
              <p className="text-sm text-destructive">{errors.password.message}</p>
            )}
            <FieldDescription>
              Must be at least 8 characters long.
            </FieldDescription>
          </Field>

          <Field>
            <Button
              className="h-11 font-semibold"
              type="submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Creating account…" : "Create account"}
            </Button>

            {signupError && (
              <p role="alert" className="text-sm text-destructive">
                {signupError}
              </p>
            )}

            <FieldDescription className="text-center">
              Already have an account? <Link href="/auth/login">Sign in</Link>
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
    </div>
  );
}
