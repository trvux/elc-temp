import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";

import { STOCK_STATUS, STOCK_STATUS_MAP, resolveDefaultVariant, resolveProductDisplayPrice, toLegacyStockStatusForBadge, type ProductWithRelations } from "@/modules/catalog/domain";
import { vnd } from "@/modules/catalog/presentation/components/public/rex/money";
import { Badge } from "@/shared/components/rex/ui/badge";
import { primaryImageUrl } from "@/shared/lib/image-asset";

/**
 * Thẻ sản phẩm trong danh sách (FE mới): ảnh, thương hiệu, tên (h3, liên kết phủ cả thẻ), giá, nút Zalo nổi trên lớp phủ.
 * Giá 0 hoặc không có: "Liên hệ báo giá". Tình trạng chỉ hiện khi khác "Còn hàng" (mặc định không cần nhắc).
 * GAP: patterns/ chưa có thẻ sản phẩm (ProductCard ở PR #143); dựng riêng cho lane trên token pane.
 */
export function ProductCardRex({ product, priority = false, action }: { product: ProductWithRelations; priority?: boolean; /** Nút Zalo "Mua ngay" do nơi gọi đưa vào (rex/ không import component cũ). */ action?: ReactNode }) {
  const price = resolveProductDisplayPrice(product);
  const variant = resolveDefaultVariant(product);
  const discount = variant?.discountPercent ?? 0;
  const image = primaryImageUrl(product.images);
  const stock = toLegacyStockStatusForBadge(product.displayStockStatus);
  return (
    <article className="group relative flex h-full min-w-0 flex-col gap-3 rounded-lg bg-background p-3">
      <div className="relative aspect-square w-full overflow-hidden rounded-md bg-white">
        {image && (
          <Image
            src={image}
            alt={product.images[0]?.alt || `${product.name} chính hãng tại Điện máy ELC`}
            fill
            sizes="(min-width: 80rem) 16rem, (min-width: 48rem) 33vw, 50vw"
            className="object-contain p-3"
            priority={priority}
          />
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {product.brand?.name && <span className="font-mono text-xs text-muted-foreground uppercase">{product.brand.name}</span>}
        <h3 className="line-clamp-2 min-h-10 text-sm font-normal tracking-tight text-balance">
          <Link
            href={`/san-pham/${product.slug}`}
            prefetch={false}
            className="transition-colors group-hover:text-primary after:absolute after:inset-0 focus-visible:outline-2 focus-visible:outline-ring"
          >
            {product.name}
          </Link>
        </h3>
        <p className="mt-auto flex flex-wrap items-baseline gap-x-2 font-mono text-sm">
          <span>{price > 0 ? vnd(price) : "Liên hệ báo giá"}</span>
          {price > 0 && discount > 0 && variant && (
            <>
              <s className="text-xs text-muted-foreground">{vnd(variant.originalPrice ?? 0)}</s>
              <span className="text-xs text-destructive">-{discount}%</span>
            </>
          )}
        </p>
        {stock && stock !== STOCK_STATUS.IN_STOCK && STOCK_STATUS_MAP[stock] && (
          <Badge variant="secondary" className="mt-1">{STOCK_STATUS_MAP[stock]}</Badge>
        )}
      </div>
      {action && <div className="relative z-10">{action}</div>}
    </article>
  );
}
