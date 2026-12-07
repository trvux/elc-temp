"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

import { Button, buttonVariants } from "@/shared/components/ui/button";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/shared/components/ui/input-otp";

import { useRequestMagicLink, useVerifyMagicLinkCode } from "../hooks/useMagicLink";

/** Nhập mã 6 số gửi qua email. Thành công thì server chuyển trang (như bản cũ). */
export function VerifyCodeForm() {
  const email = useSearchParams().get("email") ?? "";
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const verify = useVerifyMagicLinkCode();
  const resend = useRequestMagicLink();

  if (!email) {
    return (
      <>
        <p className="text-sm text-muted-foreground">Thiếu địa chỉ email.</p>
        <Link href="/login" className={buttonVariants({ variant: "outline" })}>
          Quay lại đăng nhập
        </Link>
      </>
    );
  }

  return (
    <>
      <p id="verify-description" className="text-sm text-muted-foreground">
        Mã đã gửi tới <span className="text-foreground">{email}</span>.
      </p>
      <form
        className="flex flex-col items-center gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (code.length !== 6 || verify.isPending) return;
          setError(null);
          verify.mutate({ email, code }, { onSuccess: (r) => r.error && setError(r.error) });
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
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <InputOTPSlot key={i} index={i} />
            ))}
          </InputOTPGroup>
        </InputOTP>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" className="w-full" disabled={code.length !== 6 || verify.isPending}>
          {verify.isPending ? "Đang kiểm tra..." : "Đăng nhập"}
        </Button>
        <Button type="button" variant="ghost" size="sm" disabled={resend.isPending} onClick={() => resend.mutate(email)}>
          Gửi lại mã
        </Button>
      </form>
    </>
  );
}
