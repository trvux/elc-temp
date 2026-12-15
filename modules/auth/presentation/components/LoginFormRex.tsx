"use client";

import { useRouter } from "next/navigation";
import Script from "next/script";
import { useState } from "react";

import { GoogleIcon } from "@/shared/components/molecules/auth/google-icon";
import { Pane } from "@/shared/components/rex/patterns/pane";
import { Button } from "@/shared/components/rex/ui/button";
import { Input } from "@/shared/components/rex/ui/input";
import { Label } from "@/shared/components/rex/ui/label";
import { Separator } from "@/shared/components/rex/ui/separator";

import { useGoogleLogin } from "../hooks/useGoogleLogin";
import { useRequestMagicLink } from "../hooks/useMagicLink";

/** Đăng nhập giao diện mới: cùng logic với LoginForm, chỉ đổi phần trình bày. */
export function LoginFormRex() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const googleLogin = useGoogleLogin();
  const requestMagicLinkMutation = useRequestMagicLink();
  const googleError = googleLogin.result?.error;
  const shownError = error || googleError;

  function handleContinueWithEmail() {
    setError(null);
    requestMagicLinkMutation.mutate(email, {
      onSuccess: (result) => {
        if (result.error) {
          setError(result.error);
          return;
        }
        router.push(`/login/verify?email=${encodeURIComponent(email)}`);
      },
    });
  }

  return (
    <div className="flex w-full max-w-sm min-w-0 flex-col gap-6">
      <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" />
      <div className="flex flex-col items-center gap-2 text-center">
        <h1 className="text-3xl font-normal tracking-tight text-balance">Mát lành mọi không gian</h1>
        <p className="text-sm text-muted-foreground">Máy lạnh, khí tươi & dự án trọn gói cho ngôi nhà của bạn</p>
      </div>

      <Pane title="Đăng nhập">
        <Button
          variant="outline"
          size="lg"
          className="w-full"
          disabled={!googleLogin.ready || googleLogin.isPending || !!googleLogin.configError}
          onClick={googleLogin.signIn}
        >
          <GoogleIcon aria-hidden="true" className="size-4" />
          {googleLogin.isPending ? "Đang đăng nhập..." : "Tiếp tục với Google"}
        </Button>
        {googleLogin.configError && (
          <p role="alert" className="text-sm text-destructive">{googleLogin.configError}</p>
        )}

        <div className="flex items-center gap-3">
          <Separator className="flex-1" />
          <span className="text-sm text-muted-foreground">hoặc</span>
          <Separator className="flex-1" />
        </div>

        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (email && !requestMagicLinkMutation.isPending) handleContinueWithEmail();
          }}
        >
          <div className="flex flex-col gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              aria-invalid={!!shownError}
              aria-describedby={shownError ? "login-error" : undefined}
              placeholder="Nhập email của bạn"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <Button type="submit" size="lg" className="w-full" disabled={!email || requestMagicLinkMutation.isPending}>
            {requestMagicLinkMutation.isPending ? "Đang gửi..." : "Tiếp tục với email"}
          </Button>
        </form>

        {shownError && (
          <p id="login-error" role="alert" className="text-sm text-destructive">{shownError}</p>
        )}
      </Pane>
    </div>
  );
}
