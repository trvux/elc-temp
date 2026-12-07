"use client";

import Script from "next/script";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Separator } from "@/shared/components/ui/separator";

import { useGoogleLogin } from "../hooks/useGoogleLogin";
import { useRequestMagicLink } from "../hooks/useMagicLink";

/** Đăng nhập: Google hoặc nhận mã qua email. Logic giữ như bản cũ, giao diện dựng lại (#168). */
export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const google = useGoogleLogin();
  const requestLink = useRequestMagicLink();
  const shownError = error || google.result?.error || google.configError;

  return (
    <>
      <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" />
      <Button
        type="button"
        size="lg"
        className="w-full"
        disabled={!google.ready || google.isPending || !!google.configError}
        onClick={google.signIn}
      >
        {google.isPending ? "Đang đăng nhập..." : !google.ready && !google.configError ? "Đang tải Google..." : "Tiếp tục với Google"}
      </Button>
      <div className="flex items-center gap-3 font-mono text-xs text-muted-foreground">
        <Separator className="flex-1" />
        hoặc
        <Separator className="flex-1" />
      </div>
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          setError(null);
          requestLink.mutate(email, {
            onSuccess: (result) => {
              if (result.error) return setError(result.error);
              router.push(`/login/verify?email=${encodeURIComponent(email)}`);
            },
          });
        }}
      >
        <Label htmlFor="login-email">Email</Label>
        <Input
          id="login-email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          aria-invalid={!!shownError}
          aria-describedby={shownError ? "login-error" : undefined}
        />
        {shownError && (
          <p id="login-error" role="alert" className="text-sm text-destructive">
            {shownError}
          </p>
        )}
        <Button type="submit" size="lg" variant="secondary" disabled={requestLink.isPending}>
          {requestLink.isPending ? "Đang gửi mã..." : "Nhận mã đăng nhập"}
        </Button>
      </form>
    </>
  );
}
