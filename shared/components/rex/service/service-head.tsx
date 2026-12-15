import { ServiceBreadcrumbs } from "@/shared/components/rex/service/service-breadcrumbs";
import { MonoLabel } from "@/shared/components/rex/patterns/mono-label";

/**
 * Đầu trang dịch vụ (FE mới): đường dẫn, nhãn mono, MỘT h1, một câu, hành động.
 * GAP: patterns/ chưa có pane đầu trang con có h1 (Pane luôn là h2); dựng riêng cho lane trên token pane.
 */
export function ServiceHead({
  crumbs,
  eyebrow,
  title,
  description,
  children,
}: {
  crumbs: { label: string; href?: string }[];
  eyebrow?: string;
  title: string;
  description?: string | null;
  children?: React.ReactNode;
}) {
  return (
    <header className="flex min-w-0 flex-col gap-4 rounded-xl bg-pane p-6 md:p-10">
      <ServiceBreadcrumbs items={crumbs} />
      <div className="flex max-w-3xl flex-col gap-3">
        {eyebrow && <MonoLabel>{eyebrow}</MonoLabel>}
        <h1 className="text-3xl font-normal tracking-tight text-balance md:text-5xl">{title}</h1>
        {description && <p className="text-base text-muted-foreground text-pretty md:text-lg">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-3">{children}</div>}
    </header>
  );
}
