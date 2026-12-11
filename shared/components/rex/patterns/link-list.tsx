import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

/**
 * Danh sách liên kết: mỗi dòng nhãn bên trái, số hoặc ghi chú bên phải. Là `<ul>` với con `<li>`.
 * `columns={3}` chia cột theo bề rộng khung chứa gần nhất có `@container` (pane), không theo màn hình.
 */
export function LinkList({
  label,
  columns = 1,
  items,
}: {
  label: string;
  columns?: 1 | 3;
  items: { href: string; label: string; value?: React.ReactNode }[];
}) {
  return (
    <ul
      aria-label={label}
      className={
        columns === 3
          ? "grid gap-x-6 @xl:grid-cols-2 @4xl:grid-cols-3"
          : "flex flex-col"
      }
    >
      {items.map((item) => (
        <li key={item.label}>
          <Link
            href={item.href}
            prefetch={false}
            className="flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
          >
            <span className="min-w-0 truncate">{item.label}</span>
            <span className="flex shrink-0 items-center gap-2 text-muted-foreground">
              {item.value !== undefined && (
                <span className="font-mono tabular-nums text-foreground">
                  {item.value}
                </span>
              )}
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
