import Link from "next/link";

import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/shared/components/rex/ui/breadcrumb";
import type { Crumb } from "./types";

/** Đường dẫn: mục có href là liên kết, mục cuối là trang hiện tại. Dùng Breadcrumb của rex/ui. */
export function Crumbs({ items }: { items: Crumb[] }) {
  return (
    <Breadcrumb aria-label="Đường dẫn" className="px-6 pt-4">
      <BreadcrumbList>
        {items.map((c, i) => (
          <BreadcrumbItem key={`${i}-${c.label}`}>
            {i > 0 && <BreadcrumbSeparator />}
            {c.href ? <BreadcrumbLink render={<Link href={c.href} prefetch={false} />}>{c.label}</BreadcrumbLink> : <BreadcrumbPage className="min-w-0 break-words">{c.label}</BreadcrumbPage>}
          </BreadcrumbItem>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
