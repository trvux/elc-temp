import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ShieldCheck } from "lucide-react";

import type { ProductWithRelations } from "@/modules/catalog/domain";
import { FaqPane } from "@/shared/components/rex/article/faq-pane";
import { Pane } from "@/shared/components/rex/patterns/pane";
import { MonoLabel } from "@/shared/components/rex/patterns/mono-label";
import { ServiceBreadcrumbs } from "@/shared/components/rex/service/service-breadcrumbs";

import { ProductCardRex } from "./product-card-rex";

export type QuickNavGroup = { label: string; items: { id: string; slug: string; name: string; label: string }[] };

/**
 * Danh sách sản phẩm của nhóm, danh mục, thương hiệu và kết quả tìm (FE mới, elc-temp#115). Chỉ trình bày:
 * dữ liệu, bộ lọc (client), JSON-LD và ghi lượt tìm do nơi gọi đưa vào.
 * Thứ tự: đầu trang (đường dẫn, h1, xem nhanh) rồi Pane lưới (công cụ lọc + thẻ), mô tả dài (sau lưới), hỏi đáp.
 */
export function ProductListView({
  crumbs,
  title,
  image,
  warranty,
  quickNavGroups,
  controls,
  products,
  renderAction,
  totalCount,
  emptyText,
  description,
  faqs,
  extra,
}: {
  crumbs: { label: string; href?: string }[];
  title: string;
  image?: { src: string; alt: string } | null;
  warranty?: string | null;
  quickNavGroups: QuickNavGroup[];
  controls: ReactNode;
  products: ProductWithRelations[];
  /** Nút trên mỗi thẻ (Zalo "Mua ngay"), do nơi gọi dựng. */
  renderAction?: (product: ProductWithRelations) => ReactNode;
  totalCount: number;
  emptyText: string;
  description?: ReactNode;
  faqs: { id: string; question: string; answer: string }[];
  extra?: ReactNode;
}) {
  return (
    <main data-surface="marketing" className="flex min-w-0 flex-col gap-1.5 p-1.5">
      <header className="flex min-w-0 flex-col gap-4 rounded-xl bg-pane p-6 md:p-10">
        <ServiceBreadcrumbs items={crumbs} />
        <div className="flex min-w-0 items-center gap-4">
          {image && (
            <div className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-white">
              <Image src={image.src} alt={image.alt} fill sizes="4rem" className="object-contain p-1" />
            </div>
          )}
          <h1 className="min-w-0 text-3xl font-normal tracking-tight text-balance break-words md:text-5xl">{title}</h1>
        </div>
        {warranty && (
          <p className="flex max-w-3xl items-start gap-2 text-sm text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span><span className="text-foreground">Chính sách bảo hành: </span>{warranty}</span>
          </p>
        )}
        {quickNavGroups.length > 0 && (
          <nav aria-label="Xem nhanh theo phân khúc" className="flex flex-col gap-3">
            {quickNavGroups.map((group, i) => (
              <div key={group.label} className="flex min-w-0 flex-col gap-2">
                <MonoLabel id={`quick-nav-${i}`}>{group.label}</MonoLabel>
                <ul aria-labelledby={`quick-nav-${i}`} className="flex flex-wrap gap-1.5">
                  {group.items.map((item) => (
                    <li key={item.id}>
                      <Link
                        href={`/san-pham/${item.slug}`}
                        aria-label={item.name}
                        className="flex min-h-11 items-center rounded-md bg-background px-3 text-sm transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-ring"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        )}
      </header>

      <Pane title="Danh sách sản phẩm" description={`${totalCount} sản phẩm`}>
        <div className="flex flex-wrap items-center gap-2">{controls}</div>
        {products.length > 0 ? (
          <ul className="grid grid-cols-2 gap-1.5 md:grid-cols-3 xl:grid-cols-4">
            {products.map((product, i) => (
              <li key={product.id} className="flex min-w-0 flex-col">
                <ProductCardRex product={product} priority={i < 4} action={renderAction?.(product)} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-start gap-2 py-6">
            <p className="text-sm text-muted-foreground">{emptyText}</p>
            <Link href="/san-pham" className="text-sm underline underline-offset-4">Xem tất cả sản phẩm</Link>
          </div>
        )}
      </Pane>

      {description && <Pane title="Giới thiệu">{description}</Pane>}
      <FaqPane faqs={faqs} />
      {extra}
    </main>
  );
}
