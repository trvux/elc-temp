"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

import { Pane } from "@/shared/components/rex/patterns/pane";
import { Button } from "@/shared/components/rex/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/shared/components/rex/ui/input-otp";

import { useRequestMagicLink, useVerifyMagicLinkCode } from "../hooks/useMagicLink";

/** Nhập mã 6 số giao diện mới: cùng logic với VerifyCodeForm, chỉ đổi phần trình bày. */
export function VerifyCodeFormRex() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get("email") ?? "";

  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const verifyCodeMutation = useVerifyMagicLinkCode();
  const requestMagicLinkMutation = useRequestMagicLink();

  function handleVerify() {
    setError(null);
    verifyCodeMutation.mutate(
      { email, code },
      { onSuccess: (result) => { if (result.error) setError(result.error); } },
    );
  }

  if (!email) {
    return (
      <div className="flex w-full max-w-sm min-w-0 flex-col items-center gap-4 text-center">
        <h1 className="text-2xl font-normal tracking-tight">Thiếu địa chỉ email</h1>
        <Button variant="outline" size="lg" onClick={() => router.push("/login")}>Quay lại đăng nhập</Button>
      </div>
    );
  }

  return (
    <div className="flex w-full max-w-sm min-w-0 flex-col gap-6">
      <div className="flex flex-col items-center gap-2 text-center">
        <h1 className="text-2xl font-normal tracking-tight">Kiểm tra email của bạn</h1>
        <p id="verify-description" className="text-sm break-words text-muted-foreground">
          Chúng tôi đã gửi mã đến <strong className="font-medium text-foreground">{email}</strong>
        </p>
      </div>

      <Pane title="Nhập mã xác thực">
        <form
          className="flex flex-col items-center gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (code.length === 6 && !verifyCodeMutation.isPending) handleVerify();
          }}
        >
          <InputOTP
            maxLength={6}
            value={code}
            onChange={setCode}
            autoFocus
            autoComplete="one-time-code"
            aria-label="Mã xác thực 6 chữ số"
            aria-describedby="verify-description"
          >
            <InputOTPGroup>
              {[0, 1, 2, 3, 4, 5].map((i) => <InputOTPSlot key={i} index={i} />)}
            </InputOTPGroup>
          </InputOTP>

          <Button type="submit" size="lg" className="w-full" disabled={code.length < 6 || verifyCodeMutation.isPending}>
            {verifyCodeMutation.isPending ? "Đang xác thực..." : "Xác thực email"}
          </Button>

          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

          <div className="flex w-full justify-between gap-2">
            <Button
              type="button"
              variant="link"
              size="sm"
              disabled={requestMagicLinkMutation.isPending}
              onClick={() => requestMagicLinkMutation.mutate(email)}
            >
              {requestMagicLinkMutation.isPending ? "Đang gửi..." : "Gửi lại mã"}
            </Button>
            <Button type="button" variant="link" size="sm" onClick={() => router.push("/login")}>
              Dùng email khác
            </Button>
          </div>
        </form>
      </Pane>
    </div>
  );
}
