import { DitherPanel } from "@/shared/components/patterns/dither-panel";

/** Khung đăng nhập: form bên trái, pane dither bên phải (từ 56rem). Màn hẹp chỉ còn form. */
export function AuthShell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main id="main" className="grid min-h-dvh gap-1.5 p-1.5 min-[56rem]:grid-cols-2">
      <section aria-labelledby="auth-title" className="flex flex-col rounded-xl bg-card p-6 min-[56rem]:p-10">
        <p className="flex items-center gap-2 text-sm">
          <span className="flex size-7 items-center justify-center rounded-lg bg-primary text-primary-foreground">E</span>
          Điện máy ELC
        </p>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="flex w-full max-w-sm flex-col gap-4">
            <h1 id="auth-title" className="text-3xl font-normal tracking-tight">
              {title}
            </h1>
            {children}
          </div>
        </div>
        <p className="font-mono text-xs text-muted-foreground">Hệ thống quản trị</p>
      </section>
      <div className="relative hidden overflow-hidden rounded-xl bg-card min-[56rem]:block">
        <p className="relative z-10 max-w-xs p-10 text-2xl font-normal tracking-tight">
          Yêu cầu tư vấn, sản phẩm, dự án.
          <span className="text-muted-foreground"> Một chỗ cho mọi việc của ELC.</span>
        </p>
        <DitherPanel className="absolute inset-0 size-full" />
      </div>
    </main>
  );
}
