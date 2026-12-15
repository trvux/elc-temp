import Link from "next/link";
import { Fragment } from "react";

import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/shared/components/rex/ui/breadcrumb";
import type { Crumb } from "./types";

/** Đường dẫn: mục có href là liên kết, mục cuối là trang hiện tại. Dùng Breadcrumb của rex/ui. */
export function Crumbs({ items }: { items: Crumb[] }) {
  return (
    <Breadcrumb aria-label="Đường dẫn" className="px-6 pt-4">
      <BreadcrumbList>
        {items.map((c, i) => (
          <Fragment key={`${i}-${c.label}`}>
            {/* Dấu ngăn là <li> riêng, ngang hàng với mục; lồng trong <li> sẽ bị trình duyệt tách ra và làm hydration lệch. */}
            {i > 0 && <BreadcrumbSeparator />}
            <BreadcrumbItem>
              {c.href ? <BreadcrumbLink render={<Link href={c.href} prefetch={false} />}>{c.label}</BreadcrumbLink> : <BreadcrumbPage className="min-w-0 break-words">{c.label}</BreadcrumbPage>}
            </BreadcrumbItem>
          </Fragment>
        ))}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
