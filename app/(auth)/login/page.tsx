import { LoginForm } from "@/modules/auth/presentation/components/LoginForm";
import { AuthShell } from "@/shared/components/patterns/auth-shell";

export default function LoginPage() {
  return (
    <AuthShell title="Đăng nhập">
      <LoginForm />
    </AuthShell>
  );
}
