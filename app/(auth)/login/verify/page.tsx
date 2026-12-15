import { cookies } from "next/headers";
import { Suspense } from "react";

import { AuthLayout } from "@/shared/components/organisms/layout/auth/auth-layout";
import { AuthShellRex } from "@/shared/components/rex/form/auth-shell";
import { VerifyCodeForm } from "@/modules/auth/presentation/components/VerifyCodeForm";
import { VerifyCodeFormRex } from "@/modules/auth/presentation/components/VerifyCodeFormRex";
import { PUBLIC_UI_COOKIE, isPublicUiNew } from "@/shared/lib/admin-ui";

export default async function VerifyPage() {
  const useRex = isPublicUiNew((await cookies()).get(PUBLIC_UI_COOKIE)?.value);
  if (useRex) {
    return (
      <AuthShellRex>
        <Suspense>
          <VerifyCodeFormRex />
        </Suspense>
      </AuthShellRex>
    );
  }
  return (
    <AuthLayout>
      <Suspense>
        <VerifyCodeForm />
      </Suspense>
    </AuthLayout>
  );
}
