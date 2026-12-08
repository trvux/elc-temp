import { Suspense } from "react";

import { VerifyCodeForm } from "@/modules/auth/presentation/components/VerifyCodeForm";
import { AuthShell } from "@/shared/components/patterns/auth-shell";

export default function VerifyPage() {
  return (
    <AuthShell title="Nhập mã đăng nhập">
      <Suspense>
        <VerifyCodeForm />
      </Suspense>
    </AuthShell>
  );
}
