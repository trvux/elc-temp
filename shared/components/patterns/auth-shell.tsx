/** Khung trang đăng nhập: một Pane giữa màn hình. */
export function AuthShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main id="main" className="flex min-h-dvh items-center justify-center p-1.5">
      <section aria-labelledby="auth-title" className="flex w-full max-w-sm flex-col gap-4 rounded-xl bg-card p-6">
        <h1 id="auth-title" className="text-2xl font-normal tracking-tight">
          {title}
        </h1>
        {children}
      </section>
    </main>
  );
}
