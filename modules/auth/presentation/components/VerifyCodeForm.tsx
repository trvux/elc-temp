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
  const [sent, setSent] = useState(false);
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
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (verify.isPending) return;
          if (code.length !== 6) return setError("Nhập đủ 6 số trong email.");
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
          containerClassName="w-full"
        >
          <InputOTPGroup className="w-full gap-2">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <InputOTPSlot key={i} index={i} className="h-12 flex-1 rounded-full border text-lg first:rounded-full last:rounded-full" />
            ))}
          </InputOTPGroup>
        </InputOTP>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" size="lg" variant={code.length === 6 ? "default" : "secondary"} disabled={verify.isPending}>
          {verify.isPending ? "Đang kiểm tra..." : "Đăng nhập"}
        </Button>
        <p className="flex items-center justify-between text-sm text-muted-foreground">
          <Link href="/login" className="transition-opacity hover:opacity-60">
            Đổi email
          </Link>
          <button
            type="button"
            className="transition-opacity hover:opacity-60 disabled:opacity-40"
            disabled={resend.isPending}
            onClick={() => resend.mutate(email, { onSuccess: () => setSent(true) })}
          >
            {resend.isPending ? "Đang gửi..." : sent ? "Đã gửi lại" : "Gửi lại mã"}
          </button>
        </p>
      </form>
    </>
  );
}
