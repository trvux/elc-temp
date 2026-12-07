import Link from "next/link";

/**
 * Khung đăng nhập theo cơ chế Superlogical: hai pane cao gần bằng màn hình, bo 22px, khe 6px.
 * Trái: nền gradient + hạt, tiêu đề hai tông neo giữa-trái. Phải: form. Dưới: chân trang một dòng mono.
 */
export function AuthShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-col gap-1.5 p-1.5 min-[56rem]:p-8 min-[56rem]:pb-4">
      <main
        id="main"
        className="flex flex-1 flex-col gap-1.5 min-[56rem]:grid min-[56rem]:grid-cols-[3fr_2fr]"
      >
        <div
          aria-hidden="true"
          className="mesh relative flex min-h-44 flex-col justify-between gap-6 overflow-hidden rounded-[22px] p-6 text-ink min-[56rem]:p-8"
        >
          <span className="grain" />
          <span className="relative flex size-10 items-center justify-center rounded-xl bg-paper/80 font-mono text-sm backdrop-blur">
            ELC
          </span>
          <p className="relative max-w-md text-xl leading-tight font-normal tracking-tight min-[56rem]:text-3xl">
            Một chỗ cho mọi việc của ELC.
            <span className="block text-ink/60">
              Yêu cầu tư vấn, sản phẩm, dự án.
            </span>
          </p>
          <span className="hidden min-[56rem]:block" />
        </div>

        <section
          aria-labelledby="auth-title"
          className="flex flex-1 flex-col items-center justify-center rounded-[22px] bg-card px-6 py-10 min-[56rem]:p-12"
        >
          <div className="flex w-full max-w-sm flex-col gap-5">
            <h1
              id="auth-title"
              className="text-3xl leading-tight font-normal tracking-tight"
            >
              {title}
              <span className="block text-muted-foreground">
                Hệ thống quản trị ELC.
              </span>
            </h1>
            {children}
          </div>
        </section>
      </main>

      <footer className="flex items-center gap-4 px-2 py-2 font-mono text-xs text-muted-foreground">
        <span className="text-foreground">Điện máy ELC</span>
        <span aria-hidden="true" className="h-px flex-1 bg-border" />
        <Link href="/" className="transition-opacity hover:opacity-60">
          Trang chủ
        </Link>
        <span>© {new Date().getFullYear()}</span>
      </footer>
    </div>
  );
}
