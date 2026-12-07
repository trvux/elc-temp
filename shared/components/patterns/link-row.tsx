import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

/** Một dòng là một liên kết: nhãn bên trái, số hoặc ghi chú bên phải. */
export function LinkRow({
  href,
  label,
  value,
}: {
  href: string;
  label: string;
  value?: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      prefetch={false}
      className="flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
    >
      <span className="min-w-0 truncate">{label}</span>
      <span className="flex shrink-0 items-center gap-2 text-muted-foreground">
        {value !== undefined && <span className="font-mono tabular-nums text-foreground">{value}</span>}
        <ArrowUpRight className="size-4" />
      </span>
    </Link>
  );
}
