import { Logo } from "@/shared/components/rex/patterns/logo";

/** Khung trang đăng nhập (giao diện mới): logo về trang chủ, một vùng chính, chân trang bản quyền. Không có header/footer của site. */
export function AuthShellRex({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh min-w-0 flex-col bg-background text-foreground">
      <header className="flex items-center px-4 py-3 sm:px-6">
        <Logo />
      </header>
      <main className="flex min-w-0 flex-1 flex-col items-center justify-center px-4 py-8 sm:py-12">
        {children}
      </main>
      <footer className="px-4 py-6 text-center text-sm text-muted-foreground sm:px-6">
        © {new Date().getFullYear()} Điện máy ELC. Đã đăng ký bản quyền.
      </footer>
    </div>
  );
}
