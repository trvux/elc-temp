"use client";

import { useEffect } from "react";
import { Button } from "@/shared/components/ui/button";

export default function PublicError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[PublicError]", error);
  }, [error]);

  return (
    <div>
      <h1>Không thể tải trang</h1>
      <p>Đã xảy ra lỗi tạm thời. Vui lòng thử lại sau vài giây.</p>
      {error.digest && <p>#{error.digest}</p>}
      <Button onClick={reset} variant="outline" size="sm">
        Thử lại
      </Button>
    </div>
  );
}
