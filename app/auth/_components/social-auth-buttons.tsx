"use client";

import { Button } from "@/components/ui/button";
import {
  SUPPORTED_OAUTH_PROVIDER_DETAILS,
  SUPPORTED_OAUTH_PROVIDERS,
} from "@/lib/auth/o-auth-providers";
import { authClient } from "@/lib/auth/auth-client";
import { toast } from "sonner";

export function SocialAuthButtons({
  callbackURL = "/",
}: {
  callbackURL?: string;
}) {
  return SUPPORTED_OAUTH_PROVIDERS.map((provider) => {
    const Icon = SUPPORTED_OAUTH_PROVIDER_DETAILS[provider].Icon;

    return (
      <Button
        variant="outline"
        className="h-11"
        key={provider}
        onClick={async () => {
          const res = await authClient.signIn.social({
            provider,
            callbackURL,
          });

          if (res.error) {
            toast.error(res.error.message);
          }
        }}
      >
        <Icon aria-hidden="true" />
        Continue with {SUPPORTED_OAUTH_PROVIDER_DETAILS[provider].name}
      </Button>
    );
  });
}
