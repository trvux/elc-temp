import { cookies } from "next/headers";

import { AuthLayout } from "@/shared/components/organisms/layout/auth/auth-layout";
import { AuthShellRex } from "@/shared/components/rex/form/auth-shell";
import { LoginForm } from "@/modules/auth/presentation/components/LoginForm";
import { LoginFormRex } from "@/modules/auth/presentation/components/LoginFormRex";
import { PUBLIC_UI_COOKIE, isPublicUiNew } from "@/shared/lib/admin-ui";

export default async function LoginPage() {
  const useRex = isPublicUiNew((await cookies()).get(PUBLIC_UI_COOKIE)?.value);
  if (useRex) {
    return (
      <AuthShellRex>
        <LoginFormRex />
      </AuthShellRex>
    );
  }
  return (
    <AuthLayout>
      <LoginForm />
    </AuthLayout>
  );
}
