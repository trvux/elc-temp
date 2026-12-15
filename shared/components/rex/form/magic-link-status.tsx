import NextLink from "next/link";

import { Button } from "@/shared/components/rex/ui/button";

type State = "loading" | "invalid" | "error";

/** Trạng thái trang /magic-link (giao diện mới): đang vào, liên kết hỏng, hoặc thất bại. */
export function MagicLinkStatusRex({ state, message }: { state: State; message?: string }) {
  const title =
    state === "loading" ? "Đang đăng nhập" : state === "invalid" ? "Liên kết không hợp lệ" : "Đăng nhập thất bại";
  return (
    <div className="flex w-full max-w-sm min-w-0 flex-col items-center gap-4 text-center">
      <h1 className="text-2xl font-normal tracking-tight">{title}</h1>
      {state === "loading" ? (
        <p role="status" className="text-sm text-muted-foreground">Vui lòng chờ trong giây lát.</p>
      ) : (
        <>
          <p role={state === "error" ? "alert" : undefined} className="text-sm text-muted-foreground">
            {state === "error" && message ? `${message}. ` : ""}Quay lại đăng nhập để thử lại.
          </p>
          <Button nativeButton={false} render={<NextLink href="/login" />} size="lg">Về trang đăng nhập</Button>
        </>
      )}
    </div>
  );
}
